import { z } from "zod";
import { sourceIds, type SourceId } from "../../sources/contract.ts";

const reference = z
  .string()
  .min(1)
  .refine((id) => id.trim() === id);
const scope = { problemId: reference, segmentId: reference };

// References are reviewed group IDs across the batch, never platform usernames.
// A null reference means the reviewer could not establish independence.
const accountSchema = z.strictObject({
  ...scope,
  revisionId: reference,
  originalPlatform: z.enum(sourceIds).nullable(),
  contributorRef: reference.nullable(),
  incidentRef: reference.nullable(),
  firsthand: z.boolean().nullable(),
  duplicateOf: reference.nullable(),
  withdrawn: z.boolean(),
});
const batchSchema = z.strictObject({
  ...scope,
  kind: z.literal("synthetic"),
  accounts: z.array(accountSchema),
});
export type ReviewedAccount = z.infer<typeof accountSchema>;
const accountFields = accountSchema.keyof().options;
type Batch = z.infer<typeof batchSchema>;
type Exclusion = {
  revisionId: string;
  reason:
    | "withdrawn"
    | "conflicting_revision"
    | "out_of_scope"
    | "strategic"
    | "duplicate"
    | "unknown_origin"
    | "unknown_firsthand"
    | "not_firsthand"
    | "unknown_contributor"
    | "unknown_incident"
    | "same_incident"
    | "same_contributor";
  relatedRevisionId?: string;
};
type Account = {
  revisionId: string;
  platform: SourceId;
  incident: string;
  contributor: string;
};

function reconcile(accounts: ReviewedAccount[]) {
  const revisions = new Map<
    string,
    ReviewedAccount | "withdrawn" | "conflicting_revision"
  >();
  for (const account of accounts) {
    const id = account.revisionId;
    const prior = revisions.get(id);
    if (account.withdrawn || prior === "withdrawn") {
      revisions.set(id, "withdrawn");
    } else if (!prior) {
      revisions.set(id, account);
    } else if (
      prior !== "conflicting_revision" &&
      accountFields.some((field) => prior[field] !== account[field])
    ) {
      revisions.set(id, "conflicting_revision");
    }
  }
  return revisions;
}

function review(batch: Batch, row: ReviewedAccount): Account | Exclusion {
  const {
    revisionId,
    originalPlatform: platform,
    contributorRef: contributor,
    incidentRef: incident,
  } = row;
  if (row.problemId !== batch.problemId || row.segmentId !== batch.segmentId)
    return { revisionId, reason: "out_of_scope" };
  if (platform === "yc_rfs") return { revisionId, reason: "strategic" };
  if (row.duplicateOf)
    return {
      revisionId,
      reason: "duplicate",
      relatedRevisionId: row.duplicateOf,
    };
  if (!platform) return { revisionId, reason: "unknown_origin" };
  if (row.firsthand === null)
    return { revisionId, reason: "unknown_firsthand" };
  if (!row.firsthand) return { revisionId, reason: "not_firsthand" };
  if (!contributor) return { revisionId, reason: "unknown_contributor" };
  if (!incident) return { revisionId, reason: "unknown_incident" };
  return { revisionId, platform, incident, contributor };
}

// Find a witness before deduplicating. Picking one author or incident first
// can discard the only pair that differs on all three dimensions.
function independentPair(rows: Account[]): Account[] {
  let samePlatform: Account[] | undefined;
  for (const [i, a] of rows.entries()) {
    for (let j = i + 1; j < rows.length; j++) {
      const b = rows[j];
      if (a.contributor === b.contributor || a.incident === b.incident)
        continue;
      if (a.platform !== b.platform) return [a, b];
      samePlatform ??= [a, b];
    }
  }
  return samePlatform ?? [];
}

/** Preserve a cross-platform pair if one exists, then add compatible
 * accounts in revision order. This is a supporting set, not a population estimate. */
export function summarizeIndependence(input: Batch) {
  const batch = batchSchema.parse(input);
  const revisions = reconcile(batch.accounts);
  const eligible: Account[] = [];
  const exclusions: Exclusion[] = [];
  const ordered = [...revisions].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  for (const [revisionId, row] of ordered) {
    const result =
      typeof row === "string"
        ? { revisionId, reason: row }
        : review(batch, row);
    if ("reason" in result) exclusions.push(result);
    else eligible.push(result);
  }

  const incidents = new Map<string, string>();
  const contributors = new Map<string, string>();
  const platforms = new Set<SourceId>();
  const support = new Set<string>();
  for (const row of [...independentPair(eligible), ...eligible]) {
    const { revisionId, incident, contributor, platform } = row;
    if (support.has(revisionId)) continue;
    if (incidents.has(incident)) {
      exclusions.push({
        revisionId,
        reason: "same_incident",
        relatedRevisionId: incidents.get(incident),
      });
    } else if (contributors.has(contributor)) {
      exclusions.push({
        revisionId,
        reason: "same_contributor",
        relatedRevisionId: contributors.get(contributor),
      });
    } else {
      incidents.set(incident, revisionId);
      contributors.set(contributor, revisionId);
      platforms.add(platform);
      support.add(revisionId);
    }
  }
  return {
    kind: batch.kind,
    problemId: batch.problemId,
    segmentId: batch.segmentId,
    supportingRevisionIds: [...support].sort(),
    platforms: [...platforms].sort(),
    exclusions,
  };
}
