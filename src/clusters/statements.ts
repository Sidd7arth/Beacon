import { z } from "zod";
import { extractProblem } from "../intelligence/extraction/index.ts";
import { sourceIds } from "../sources/contract.ts";

export const id = z
  .string()
  .min(1)
  .max(256)
  .refine((s) => s === s.trim());
export const reportSchema = z.strictObject({
  revisionId: id,
  format: z.enum(["plain", "markup"]),
  text: z.string().max(65536),
  withdrawn: z.boolean(),
  segmentId: id.nullable(),
  originalPlatform: z.enum(sourceIds).nullable(),
  contributorRef: id.nullable(),
  incidentRef: id.nullable(),
  duplicateOf: id.nullable(),
});
type Report = z.infer<typeof reportSchema>;
type Analysis = ReturnType<typeof extractProblem>;

// Equivalences are explicit fixture annotations for complete phrases. Never
// reduce a job to a product keyword or infer a new alias from membership.
export const equivalents = z.array(z.array(id).min(2).max(16)).max(64);

// Narrow whole-phrase equivalents for suggestions. Preserve action,
// number, device and qualifiers. Never replace words inside arbitrary text.
function jobVariant(phrase: string) {
  return phrase.replace(
    /^(track|trace|locate) consignment(s?)$/,
    "$1 shipment$2",
  );
}

function barrierVariant(phrase: string) {
  return phrase.replace(
    /^(the (?:label printer|printer|scanner|router|terminal)) is disconnected$/,
    "$1 is offline",
  );
}

function phraseIndex(groups: string[][], variant: (phrase: string) => string) {
  const index = new Map<string, string>();
  const key = (phrase: string) => phrase.normalize("NFC").toLowerCase();
  for (const group of groups) {
    const phrases = group.map(key).sort();
    for (const phrase of phrases) {
      if (index.has(phrase)) throw Error("ambiguous_equivalence");
      index.set(phrase, phrases[0]);
    }
  }
  return (phrase: string) => {
    const literal = key(phrase);
    const reviewed = index.get(literal);
    if (reviewed) return reviewed;
    const alternative = variant(literal);
    // Do not silently extend a reviewed group through a built-in alias.
    return index.has(alternative) ? literal : alternative;
  };
}

export type Statement = {
  revisionId: string;
  segmentId: string;
  job: string;
  barrier: string | null;
  context: string | null;
  provenance: Pick<
    Report,
    "originalPlatform" | "contributorRef" | "incidentRef"
  >;
  evidence: Analysis;
};

type Hold =
  | "withdrawn"
  | "strategic"
  | "duplicate"
  | "uncertain_origin"
  | "unknown_segment"
  | "excluded"
  | "needs_review"
  | "possible_copy";

export function prepare(
  reports: Report[],
  jobs: string[][],
  barriers: string[][],
) {
  const jobKey = phraseIndex(jobs, jobVariant);
  const barrierKey = phraseIndex(barriers, barrierVariant);
  const held = new Map<string, Hold>();
  const unique = new Map<string, Report>();
  for (const row of reports) {
    if (row.withdrawn) held.set(row.revisionId, "withdrawn");
  }
  for (const row of reports) {
    if (held.has(row.revisionId)) continue;
    const prior = unique.get(row.revisionId);
    if (
      prior &&
      reportSchema.keyof().options.some((key) => prior[key] !== row[key])
    )
      throw Error("conflicting_revision");
    unique.set(row.revisionId, row);
  }

  const statements = new Map<string, Statement>();
  const originals = new Map<string, string>();
  for (const revisionId of [...unique.keys()].sort()) {
    const row = unique.get(revisionId)!;
    const { originalPlatform, contributorRef, incidentRef, segmentId } = row;
    if (originalPlatform === "yc_rfs") held.set(revisionId, "strategic");
    else if (row.duplicateOf) held.set(revisionId, "duplicate");
    else if (!originalPlatform) held.set(revisionId, "uncertain_origin");
    else if (!segmentId) held.set(revisionId, "unknown_segment");
    else {
      // Rebuild from A2/A3 rather than trusting supplied labels or quotes.
      const evidence = extractProblem({
        kind: "synthetic",
        revisionId,
        withdrawn: false,
        format: row.format,
        text: row.text,
      });
      const { actor, job, barrier, context } = evidence.fields;
      if (evidence.state === "excluded") {
        held.set(revisionId, "excluded");
        continue;
      }
      if (
        evidence.state !== "extracted" ||
        evidence.perspective !== "firsthand" ||
        !actor ||
        !job
      ) {
        held.set(revisionId, "needs_review");
        continue;
      }

      // Without reviewed origin data, neither identical copy gets priority.
      const text = evidence.basis.normalized.quote;
      const first = originals.get(text);
      if (first) {
        statements.delete(first);
        held.set(first, "possible_copy");
        held.set(revisionId, "possible_copy");
        continue;
      }
      originals.set(text, revisionId);
      // “Cannot export” repeats the job. It supplies no separate constraint.
      const cause =
        barrier &&
        (barrier.normalized.end <= job.normalized.start ||
          barrier.normalized.start >= job.normalized.end);
      statements.set(revisionId, {
        revisionId,
        segmentId,
        job: jobKey(job.normalized.quote),
        barrier: cause ? barrierKey(barrier.normalized.quote) : null,
        context: context?.normalized.quote.toLowerCase() ?? null,
        provenance: { originalPlatform, contributorRef, incidentRef },
        evidence,
      });
    }
  }
  return { statements, held };
}

export function compare(a: Statement, b: Statement) {
  if (a.segmentId !== b.segmentId)
    return { decision: "separate", reason: "different_segment" } as const;
  if (a.job !== b.job)
    return { decision: "separate", reason: "different_job" } as const;
  const left = a.evidence.fields.actor?.normalized.quote.toLowerCase();
  const right = b.evidence.fields.actor?.normalized.quote.toLowerCase();
  if (left?.startsWith("our ") && right?.startsWith("our ") && left !== right)
    return { decision: "review", reason: "different_actor" } as const;
  if (a.evidence.signal !== b.evidence.signal || a.context !== b.context)
    return { decision: "review", reason: "different_context" } as const;
  if (!a.barrier || !b.barrier)
    return { decision: "review", reason: "missing_constraint" } as const;
  if (a.barrier !== b.barrier)
    return { decision: "separate", reason: "different_constraint" } as const;
  return { decision: "suggest", reason: "compatible_context" } as const;
}
