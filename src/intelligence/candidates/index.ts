import { createHash } from "node:crypto";
import { z } from "zod";
import { clusterProblems } from "../../clusters/index.ts";
import { id, reportSchema, type Statement } from "../../clusters/statements.ts";
import { normalizeEvidence } from "../normalization/index.ts";

const routeRevision = "offline-candidates-v1";
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const reviewSchema = z.strictObject({
  revisionId: id,
  fingerprint: digest,
  start: z.int().nonnegative(),
  end: z.int().positive(),
  quote: id.regex(/\p{L}/u),
  focus: z.enum(["problem_frequency", "existing_workaround"]),
});
const optionsSchema = z.strictObject({
  strategicReviews: z.array(reviewSchema).max(128).default([]),
  previousRevisions: z.array(digest).max(128).default([]),
});
type Snapshot = ReturnType<typeof clusterProblems>;
type Cluster = Snapshot["clusters"][number];
type Report = z.infer<typeof reportSchema>;
type Review = z.infer<typeof reviewSchema>;

function hash(...values: unknown[]) {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

function draft(cluster: Cluster, statements: Map<string, Statement>) {
  const { clusterRevision, independence } = cluster;
  const { segmentId, supportingRevisionIds, platforms } = independence;
  const supportingStatements = supportingRevisionIds.map((key) => {
    const row = statements.get(key);
    if (!row) throw Error("missing_statement");
    return row;
  });
  // Use the cited wording, never a vocabulary alias supplied for matching.
  const { job, barrier } = supportingStatements[0].evidence.fields;
  if (!job || !barrier) throw Error("missing_problem");
  const useCase = job.normalized.quote;
  const constraint = barrier.normalized.quote;
  // The first sorted member anchors a local lineage. Siblings of a split
  // must remain distinct even if they have identical jobs and constraints.
  const candidateId = hash("problem", segmentId, cluster.members[0]);
  return {
    candidateId,
    candidateRevision: hash(routeRevision, candidateId, clusterRevision),
    clusterRevision,
    inputFingerprint: clusterRevision,
    routeRevision,
    confidence: "unmeasured",
    status: "draft",
    segmentId,
    useCase,
    constraint,
    supportingStatements,
    independence,
    missingFields: [
      ...(platforms.length < 2 ? ["second_independent_platform"] : []),
      "verified_payment_evidence",
    ],
    hypothesis: {
      proposedWedge: `Test whether guided recovery helps users ${useCase} despite the reported obstacle “${constraint}”.`,
      questions: [
        `How do people in ${segmentId} currently work around “${constraint}”?`,
        `Would an existing alternative let them ${useCase} without that step?`,
        "Does anyone pay for a workaround, and what evidence would establish that?",
      ],
    },
  } as const;
}

// A reviewed use-case span and a specific question can open a strategic
// investigation. No YC reference participates in a customer support set.
function strategicLead(row: Report, review?: Review) {
  const { revisionId, text, format, withdrawn, segmentId } = row;
  const source = normalizeEvidence({
    kind: "synthetic",
    revisionId,
    text,
    format,
    withdrawn,
  });
  const candidateId = hash("yc_rfs", revisionId);
  const inputFingerprint = hash(source.fingerprint, segmentId, review ?? null);
  const common = {
    candidateId,
    candidateRevision: hash(routeRevision, candidateId, inputFingerprint),
    inputFingerprint,
    routeRevision,
    confidence: "unmeasured",
    originalPlatform: "yc_rfs",
    revisionId,
    segmentId,
    sourceFingerprint: source.fingerprint,
    supportingRevisionIds: [],
    missingFields: [
      ...(!segmentId ? ["segment"] : []),
      "independent_demand_cluster",
      "verified_payment_evidence",
    ],
  } as const;
  if (!review)
    return {
      ...common,
      status: "needs_question",
      missingFields: [...common.missingFields, "use_case", "question"],
    } as const;
  const { focus, ...reference } = review;
  const citation = source.resolve(reference);
  const useCase = citation.normalized.quote;
  const question =
    focus === "problem_frequency"
      ? `Which independent users report recurring problems with “${useCase}”?`
      : `What workarounds do users already rely on for “${useCase}”?`;
  return {
    ...common,
    status: "awaiting_corroboration",
    citation,
    useCase,
    question,
  } as const;
}

/** Replay one complete synthetic batch. Pass back only its last currentRevisions
 * to reconcile drafts and offline research intents. No queue or provider I/O. */
export function formCandidates(batch: unknown, options: unknown = {}) {
  const parsed = optionsSchema.safeParse(options);
  if (!parsed.success) throw Error("invalid_candidate_options");
  const { strategicReviews, previousRevisions } = parsed.data;
  const snapshot = clusterProblems(batch);
  const statements = new Map(snapshot.statements.map((s) => [s.revisionId, s]));
  const candidates: ReturnType<typeof draft>[] = [];
  const pendingClusters: (Cluster & {
    reason: "insufficient_independent_accounts";
  })[] = [];
  for (const cluster of snapshot.clusters) {
    if (cluster.independence.supportingRevisionIds.length < 2)
      pendingClusters.push({
        ...cluster,
        reason: "insufficient_independent_accounts",
      });
    else candidates.push(draft(cluster, statements));
  }

  const reviews = new Map(strategicReviews.map((r) => [r.revisionId, r]));
  if (reviews.size !== strategicReviews.length) throw Error("duplicate_review");
  const strategicLeads: ReturnType<typeof strategicLead>[] = [];
  const held: Snapshot["held"] = [];
  const { reports } = z.object({ reports: z.array(reportSchema) }).parse(batch);
  const sources = new Map(reports.map((r) => [r.revisionId, r]));
  for (const item of snapshot.held) {
    const { revisionId, reason } = item;
    if (reason === "withdrawn") reviews.delete(revisionId);
    if (reason !== "strategic") {
      held.push(item);
      continue;
    }
    const source = sources.get(revisionId)!;
    if (source.duplicateOf) held.push({ revisionId, reason: "duplicate" });
    else strategicLeads.push(strategicLead(source, reviews.get(revisionId)));
    reviews.delete(revisionId);
  }
  if (reviews.size) throw Error("unknown_strategic_reference");

  const previous = new Set(previousRevisions);
  const currentRevisions = [...candidates, ...strategicLeads]
    .map((item) => item.candidateRevision)
    .sort();
  const initialResearch = [
    ...candidates.map(({ candidateRevision, hypothesis }) => ({
      candidateRevision,
      reason: "independent_accounts" as const,
      questions: hypothesis.questions,
    })),
    ...strategicLeads.flatMap((lead) =>
      lead.status === "needs_question"
        ? []
        : [
            {
              candidateRevision: lead.candidateRevision,
              reason: "strategic_question" as const,
              questions: [lead.question],
            },
          ],
    ),
  ].filter((intent) => !previous.has(intent.candidateRevision));
  return {
    kind: snapshot.kind,
    routeRevision,
    clusterVersion: snapshot.version,
    candidates,
    pendingClusters,
    strategicLeads,
    held,
    initialResearch,
    currentRevisions,
    invalidatedRevisions: [...previous]
      .filter((key) => !currentRevisions.includes(key))
      .sort(),
    clusterInvalidations: snapshot.invalidations,
  };
}
