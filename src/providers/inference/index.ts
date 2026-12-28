import { z } from "zod";
import { checkRoute } from "../validation/index.ts";

const id = z
  .string()
  .min(1)
  .max(256)
  .refine(
    (value) =>
      value === value.trim() && !/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value),
  );
const revision = {
  revisionId: id,
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
};
const model = { provider: id, model: id, version: id };
const positions = z.array(z.int().nonnegative()).max(65537);
const evidence = z.strictObject({
  ...revision,
  kind: z.literal("synthetic"),
  version: z.literal("synthetic-text-v1"),
  normalizedText: z
    .string()
    .min(1)
    .max(65536)
    .refine((text) => !/\p{Cs}/u.test(text)),
  // A2 may restrict starts and ends independently after mapping markup.
  boundaries: z.strictObject({ starts: positions, ends: positions }).optional(),
});
const snapshot = z.strictObject({
  requestId: id,
  schemaVersion: z.literal("extraction-v1"),
  assignment: z.strictObject({
    ...model,
    agent: id,
    operation: z.literal("inference"),
    location: z.enum(["local", "hosted"]),
  }),
  evidence,
});
const receipt = z.strictObject({ context: z.unknown(), evidence });
const tokens = z.int().nonnegative();
const envelope = z.strictObject({
  requestId: id,
  schemaVersion: id,
  ...model,
  finishStatus: z.enum(["complete", "abstained", "refused", "truncated"]),
  usage: z
    .strictObject({ inputTokens: tokens, outputTokens: tokens })
    .nullable(),
  confidence: z.number().finite().min(0).max(1).nullable(),
  proposal: z.unknown(),
});

const span = z.strictObject({
  start: z.int(),
  end: z.int(),
  quote: z
    .string()
    .max(2048)
    .refine((text) => text.trim().length > 0),
});
// A strict object rejects every undeclared JSON key, including __proto__.
const citedFields = z
  .strictObject({
    actor: span,
    job: span,
    context: span,
    barrier: span,
    consequence: span,
    workaround: span,
    buyingStatement: span,
  })
  .partial();
const fields = citedFields.keyof().options;
const proposalSchema = z.strictObject({
  ...revision,
  signal: z.enum([
    "pain",
    "request",
    "workaround",
    "comparison",
    "neutral",
    "unknown",
  ]),
  perspective: z.enum([
    "firsthand",
    "hearsay",
    "speculation",
    "promotion",
    "unclear",
  ]),
  fields: citedFields,
});

type Failure =
  | "invalid_snapshot"
  | "invalid_envelope"
  | "request_mismatch"
  | "schema_mismatch"
  | "route_mismatch"
  | "revision_mismatch"
  | "invalid_proposal"
  | "invalid_range"
  | "invalid_boundary"
  | "quote_mismatch";
function block(reason: Failure) {
  return { state: "blocked", reason } as const;
}

const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });

// The caller owns both the immutable request and fresh B1/A2 receipt data.
// Provider output never supplies permissions, executable callbacks or tools.
export function validateInference(
  request: unknown,
  current: unknown,
  response: unknown,
) {
  const sent = snapshot.safeParse(request);
  const received = receipt.safeParse(current);
  if (!sent.success || !received.success) return block("invalid_snapshot");
  const decision = checkRoute(received.data.context);
  if (decision.state === "blocked") return decision;
  const { route, ids } = decision;
  const expected = sent.data.assignment;
  if (
    route.agent !== expected.agent ||
    route.operation !== expected.operation ||
    route.location !== expected.location ||
    route.provider !== expected.provider ||
    route.model !== expected.model ||
    route.version !== expected.version
  )
    return block("route_mismatch");

  const original = sent.data.evidence;
  const latest = received.data.evidence;
  if (
    ids.length !== 1 ||
    ids[0] !== original.revisionId ||
    latest.revisionId !== original.revisionId ||
    latest.fingerprint !== original.fingerprint ||
    latest.normalizedText !== original.normalizedText
  )
    return block("revision_mismatch");

  const result = envelope.safeParse(response);
  if (!result.success) return block("invalid_envelope");
  const { proposal: raw, ...metadata } = result.data;
  if (metadata.requestId !== sent.data.requestId)
    return block("request_mismatch");
  if (metadata.schemaVersion !== sent.data.schemaVersion)
    return block("schema_mismatch");
  if (
    metadata.provider !== expected.provider ||
    metadata.model !== expected.model ||
    metadata.version !== expected.version
  )
    return block("route_mismatch");

  if (metadata.finishStatus !== "complete") {
    if (raw !== null) return block("invalid_envelope");
    if (metadata.finishStatus === "abstained")
      return { state: "abstained", metadata } as const;
    return { state: "pending", reason: metadata.finishStatus } as const;
  }
  const parsed = proposalSchema.safeParse(raw);
  if (!parsed.success || !Object.keys(parsed.data.fields).length)
    return block("invalid_proposal");
  const proposal = parsed.data;
  if (
    proposal.revisionId !== original.revisionId ||
    proposal.fingerprint !== original.fingerprint
  )
    return block("revision_mismatch");

  const text = original.normalizedText;
  const boundaries = new Set([text.length]);
  for (const part of segmenter.segment(text)) boundaries.add(part.index);
  for (const citation of Object.values(proposal.fields)) {
    if (!citation) return block("invalid_proposal");
    const { start, end } = citation;
    if (start < 0 || start >= end || end > text.length)
      return block("invalid_range");
    if (!boundaries.has(start) || !boundaries.has(end))
      return block("invalid_boundary");
    for (const allowed of [original.boundaries, latest.boundaries]) {
      if (
        allowed &&
        (!allowed.starts.includes(start) || !allowed.ends.includes(end))
      )
        return block("invalid_boundary");
    }
    if (text.slice(start, end) !== citation.quote)
      return block("quote_mismatch");
  }
  const missingFields = fields.filter(
    (field) => !Object.hasOwn(proposal.fields, field),
  );
  return { state: "synthetic", proposal, metadata, missingFields } as const;
}
