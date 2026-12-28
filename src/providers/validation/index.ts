import { z } from "zod";

const id = z
  .string()
  .min(1)
  .refine((value) => value.trim() === value);
const count = z.int().nonnegative();
const operation = z.enum(["inference", "embedding"]);
const space = z.strictObject({
  provider: id,
  model: id,
  version: id,
  preprocessing: id,
  dimensions: z.int().positive(),
});

const common = {
  agent: id,
  location: z.enum(["local", "hosted"]),
  available: z.boolean(),
  credentialsReady: z.boolean(),
  loadedVersion: id,
  expiresAtMs: count,
  maximumMinor: count.nullable(),
};
const assignment = z.discriminatedUnion("operation", [
  z.strictObject({
    ...common,
    operation: z.literal("inference"),
    ...space.pick({ provider: true, model: true, version: true }).shape,
  }),
  z.strictObject({
    ...common,
    operation: z.literal("embedding"),
    ...space.shape,
  }),
]);
const revision = z.strictObject({
  id,
  withdrawn: z.boolean(),
  expiresAtMs: count,
  inference: z.boolean(),
  embedding: z.boolean(),
  hostedProviders: z.array(id),
});
const context = z.strictObject({
  mode: z.enum(["local_only", "hosted_only", "hybrid"]),
  agent: id,
  operation,
  assignments: z.array(assignment),
  inputs: z.array(revision).nonempty(),
  nowMs: count,
  deadlineMs: count,
  remainingCalls: count,
});

type BlockReason =
  | "invalid_input"
  | "not_configured"
  | "ambiguous_assignment"
  | "mode_mismatch"
  | "withdrawn"
  | "permission_required"
  | "transfer_denied"
  | "expired"
  | "unavailable"
  | "credentials_missing"
  | "model_changed"
  | "budget_blocked"
  | "timeout"
  | "embedding_required"
  | "invalid_output"
  | "id_mismatch"
  | "space_mismatch"
  | "dimension_mismatch"
  | "zero_vector";

function blocked(reason: BlockReason) {
  return { state: "blocked", reason } as const;
}

// Offline policy evaluation only. The caller supplies a clock and a snapshot of
// reviewed permissions. An agent never inherits another operation's assignment.
export function checkRoute(value: unknown) {
  const parsed = context.safeParse(value);
  if (!parsed.success) return blocked("invalid_input");
  const request = parsed.data;
  const ids = request.inputs.map((input) => input.id);
  if (new Set(ids).size !== ids.length) return blocked("invalid_input");
  const matches = request.assignments.filter(
    (route) =>
      route.agent === request.agent && route.operation === request.operation,
  );
  if (!matches.length) return blocked("not_configured");
  if (matches.length !== 1) return blocked("ambiguous_assignment");
  const [route] = matches;
  if (request.mode !== "hybrid" && request.mode !== route.location + "_only")
    return blocked("mode_mismatch");
  if (request.nowMs >= request.deadlineMs) return blocked("timeout");
  if (request.nowMs >= route.expiresAtMs) return blocked("expired");
  for (const input of request.inputs) {
    if (input.withdrawn) return blocked("withdrawn");
    if (request.nowMs >= input.expiresAtMs) return blocked("expired");
    if (!input[request.operation]) return blocked("permission_required");
    if (
      route.location === "hosted" &&
      !input.hostedProviders.includes(route.provider)
    )
      return blocked("transfer_denied");
  }
  if (!route.available) return blocked("unavailable");
  if (!route.credentialsReady) return blocked("credentials_missing");
  if (route.loadedVersion !== route.version) return blocked("model_changed");
  // Preserve R1's zero spending authority, including unknown reservations.
  if (!request.remainingCalls || route.maximumMinor !== 0)
    return blocked("budget_blocked");
  return { state: "ready", route, ids } as const;
}

export const embeddingBatch = z.strictObject({
  items: z.array(
    z.strictObject({ id, space, vector: z.array(z.number().finite()) }),
  ),
  usage: z.strictObject({ inputUnits: count }).nullable(),
});

// Recheck current permissions at receipt. A failed row invalidates the whole
// batch. Nothing in this offline module can produce a verified observation.
export function validateEmbeddings(currentContext: unknown, response: unknown) {
  const decision = checkRoute(currentContext);
  if (decision.state === "blocked") return decision;
  const { route, ids } = decision;
  if (route.operation !== "embedding") return blocked("embedding_required");
  const parsed = embeddingBatch.safeParse(response);
  if (!parsed.success) return blocked("invalid_output");
  const { items, usage } = parsed.data;
  if (items.length !== ids.length) return blocked("id_mismatch");
  for (const [index, item] of items.entries()) {
    if (item.id !== ids[index]) return blocked("id_mismatch");
    const actual = item.space;
    if (
      actual.provider !== route.provider ||
      actual.model !== route.model ||
      actual.version !== route.version ||
      actual.preprocessing !== route.preprocessing
    )
      return blocked("space_mismatch");
    if (
      actual.dimensions !== route.dimensions ||
      item.vector.length !== route.dimensions
    )
      return blocked("dimension_mismatch");
    if (item.vector.every((value) => value === 0))
      return blocked("zero_vector");
  }
  return { state: "synthetic", items, usage } as const;
}
