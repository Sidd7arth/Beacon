import { createHash } from "node:crypto";
import { z } from "zod";
import { summarizeIndependence } from "../intelligence/independence/index.ts";
import {
  compare,
  equivalents,
  id,
  prepare,
  reportSchema,
  type Statement,
} from "./statements.ts";

const version = "offline-clusters-v1";
const review = { operationId: id, reviewerRef: id, reason: id };
const actionSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...review,
    type: z.literal("merge"),
    parents: z.tuple([id, id]),
  }),
  z.strictObject({
    ...review,
    type: z.literal("split"),
    parent: id,
    groups: z.array(z.array(id).min(1).max(128)).min(2).max(128),
  }),
  z.strictObject({
    ...review,
    type: z.literal("withdraw"),
    parent: id,
    revisionId: id,
  }),
]);
const batchSchema = z.strictObject({
  kind: z.literal("synthetic"),
  reports: z.array(reportSchema).max(128),
  equivalentJobs: equivalents.default([]),
  equivalentBarriers: equivalents.default([]),
  actions: z.array(actionSchema).max(256).default([]),
});
type Action = z.infer<typeof actionSchema>;
type Cluster = { clusterRevision: string; members: string[] };
type Change = { action: Action; before: Cluster[]; after: Cluster[] };

function revision(input: unknown) {
  return createHash("sha256")
    .update(JSON.stringify([version, input]))
    .digest("hex");
}

function sorted(groups: string[][]) {
  return groups
    .map((group) => [...group].sort())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

// Replaying the same partition or reversing a merge's parents is one edit.
function canonical(action: Action) {
  if (action.type === "merge") action.parents.sort();
  if (action.type === "split") action.groups = sorted(action.groups);
  return action;
}

/** Replay a bounded synthetic snapshot and its ordered review log. No storage
 * or automatic merges. Every edit cites current, immutable cluster revisions. */
export function clusterProblems(input: unknown) {
  const parsed = batchSchema.safeParse(input);
  if (!parsed.success) throw Error("invalid_cluster_batch");
  const { reports, equivalentJobs, equivalentBarriers, actions } = parsed.data;
  const { statements, held } = prepare(
    reports,
    equivalentJobs,
    equivalentBarriers,
  );
  const current = new Map<string, Cluster>();
  const changes = new Map<string, Change>();
  for (const {
    revisionId,
    segmentId,
    job,
    barrier,
    provenance,
    evidence,
  } of statements.values()) {
    const clusterRevision = revision([
      revisionId,
      segmentId,
      job,
      barrier,
      provenance,
      evidence.fingerprint,
      evidence.routeRevision,
    ]);
    current.set(clusterRevision, { clusterRevision, members: [revisionId] });
  }

  function active(key: string) {
    const cluster = current.get(key);
    if (!cluster) throw Error("stale_cluster");
    return cluster;
  }
  function statement(key: string): Statement {
    const row = statements.get(key);
    if (!row) throw Error("missing_statement");
    return row;
  }
  function assess(left: Cluster, right: Cluster) {
    // No transitive bridge through a single shared phrase or member.
    for (const a of left.members) {
      for (const b of right.members) {
        const match = compare(statement(a), statement(b));
        if (match.decision !== "suggest") return match;
      }
    }
    return { decision: "suggest", reason: "compatible_context" } as const;
  }

  for (const entry of actions) {
    const action = canonical(entry);
    const prior = changes.get(action.operationId);
    if (prior) {
      if (JSON.stringify(action) !== JSON.stringify(prior.action))
        throw Error("operation_conflict");
      continue;
    }
    const parents = action.type === "merge" ? action.parents : [action.parent];
    const before = parents.map(active);
    const members = before.flatMap((c) => c.members).sort();
    let groups: string[][];
    if (action.type === "merge") {
      if (before[0] === before[1]) throw Error("same_cluster");
      if (assess(before[0], before[1]).decision !== "suggest")
        throw Error("incompatible_merge");
      groups = [members];
    } else if (action.type === "split") {
      // Exact partition: no extra, lost or repeated statement.
      const proposed = action.groups.flat().sort();
      if (
        proposed.length !== members.length ||
        proposed.some((key, i) => members[i] !== key)
      )
        throw Error("invalid_partition");
      groups = action.groups;
    } else {
      if (!members.includes(action.revisionId)) throw Error("not_a_member");
      statements.delete(action.revisionId);
      held.set(action.revisionId, "withdrawn");
      const remaining = members.filter((key) => key !== action.revisionId);
      groups = remaining.length ? [remaining] : [];
    }

    const after = groups.map((members) => ({
      clusterRevision: revision([parents, action.operationId, members]),
      members,
    }));
    for (const parent of parents) current.delete(parent);
    for (const cluster of after) current.set(cluster.clusterRevision, cluster);
    changes.set(action.operationId, { action, before, after });
  }

  const clusters = [...current.values()].map((cluster) => {
    const rows = cluster.members.map(statement);
    const scope = {
      problemId: cluster.clusterRevision,
      segmentId: rows[0].segmentId,
    };
    const independence = summarizeIndependence({
      ...scope,
      kind: "synthetic",
      accounts: rows.map(({ revisionId, provenance, evidence }) => ({
        ...scope,
        revisionId,
        ...provenance,
        firsthand: evidence.perspective === "firsthand",
        withdrawn: false,
        duplicateOf: null,
      })),
    });
    return { ...cluster, independence };
  });
  const comparisons = clusters.flatMap((left, i) =>
    clusters.slice(i + 1).map((right) => ({
      parents: [left.clusterRevision, right.clusterRevision],
      ...assess(left, right),
    })),
  );
  const history = [...changes.values()];
  return {
    kind: parsed.data.kind,
    version,
    clusters,
    comparisons,
    statements: [...statements.values()],
    held: [...held.keys()]
      .sort()
      .map((revisionId) => ({ revisionId, reason: held.get(revisionId)! })),
    history,
    // A split has multiple successors, a final withdrawal has none.
    invalidations: history.flatMap(({ before, after }) =>
      before.map(({ clusterRevision }) => ({
        clusterRevision,
        successors: after.map((cluster) => cluster.clusterRevision),
      })),
    ),
  };
}
