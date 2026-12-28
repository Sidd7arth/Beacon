import { z } from "zod";
import { normalizeEvidence } from "../normalization/index.ts";
import {
  classify,
  fields,
  perspectives,
  signals,
  type Field,
} from "./rules.ts";

type Evidence = ReturnType<typeof normalizeEvidence>;
type Span = ReturnType<Evidence["resolve"]>;
type Assertions = Record<Field, Span | null>;

const proposalSchema = z.strictObject({
  revisionId: z.string().min(1).max(256),
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  signal: z.enum(signals),
  perspective: z.enum(perspectives),
  fields: z.partialRecord(
    z.enum(fields),
    z.strictObject({
      start: z.int().nonnegative(),
      end: z.int().positive(),
      quote: z.string().min(1).max(2048),
    }),
  ),
});

function analyze(
  evidence: Evidence,
  proposal?: z.infer<typeof proposalSchema>,
) {
  const { revisionId, fingerprint, text } = evidence;
  const identity = { revisionId, fingerprint };
  const { ranges, ...decision } = classify(text);
  if (proposal) {
    if (
      proposal.revisionId !== revisionId ||
      proposal.fingerprint !== fingerprint
    )
      throw Error("revision_mismatch");
    if (
      proposal.signal !== decision.signal ||
      proposal.perspective !== decision.perspective
    )
      throw Error("unsupported_context");
  }

  const assertions: Assertions = {
    actor: null,
    job: null,
    context: null,
    barrier: null,
    consequence: null,
    workaround: null,
    buyingStatement: null,
  };
  for (const field of fields) {
    const bounds = ranges[field];
    if (proposal) {
      const offered = proposal.fields[field];
      if (!offered) continue;
      const span = evidence.resolve({ ...identity, ...offered });
      // Even a literal quote can name the wrong actor, exclude a negation
      // or use a price as an assertion about a purchase.
      if (!bounds || bounds[0] !== offered.start || bounds[1] !== offered.end)
        throw Error("unsupported_context");
      assertions[field] = span;
    } else if (bounds) {
      const [start, end] = bounds;
      assertions[field] = evidence.resolve({
        ...identity,
        start,
        end,
        quote: text.slice(start, end),
      });
    }
  }
  const missingFields = fields.filter((field) => assertions[field] === null);
  const partial =
    proposal && fields.some((field) => ranges[field] && !assertions[field]);
  return {
    ...identity,
    kind: evidence.kind,
    normalizerVersion: evidence.version,
    routeRevision: "offline-english-v2" as const,
    ...decision,
    state: partial ? ("review" as const) : decision.state,
    reason: partial ? ("incomplete_proposal" as const) : decision.reason,
    confidence: "unmeasured" as const,
    basis: evidence.resolve({
      ...identity,
      start: 0,
      end: text.length,
      quote: text,
    }),
    fields: assertions,
    missingFields,
  };
}

/** Classify a current synthetic snapshot without providers or tools. */
export function extractProblem(input: unknown) {
  return analyze(normalizeEvidence(input));
}

/** Check a simulated extraction against the complete current snapshot. */
export function verifyProblemProposal(input: unknown, candidate: unknown) {
  const evidence = normalizeEvidence(input);
  const parsed = proposalSchema.safeParse(candidate);
  if (!parsed.success || !Object.keys(parsed.data.fields).length)
    throw Error("invalid_proposal");
  return analyze(evidence, parsed.data);
}
