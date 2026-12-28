import { z } from "zod";
import { embeddingBatch } from "../../providers/validation/index.ts";

// Bounds for a single synthetic review batch, independent of runtime storage.
const maxItems = 128;
const maxNeighbors = 10;
const item = embeddingBatch.shape.items.element;
const revisionId = item.shape.id;
const permission = z.strictObject({
  id: revisionId,
  allowRetrieval: z.boolean(),
  withdrawn: z.boolean(),
  expiresAtMs: z.int().nonnegative(),
});
const request = z.strictObject({
  queryId: revisionId,
  nowMs: z.int().nonnegative(),
  limit: z.int().min(1).max(maxNeighbors).default(maxNeighbors),
  batch: embeddingBatch.extend({
    state: z.literal("synthetic"),
    items: embeddingBatch.shape.items.min(1).max(maxItems),
  }),
  permissions: z.array(permission).max(maxItems),
});

type Space = z.infer<typeof item>["space"];
function sameSpace(a: Space, b: Space) {
  return (
    a.provider === b.provider &&
    a.model === b.model &&
    a.version === b.version &&
    a.preprocessing === b.preprocessing &&
    a.dimensions === b.dimensions
  );
}

function denial(access: z.infer<typeof permission> | undefined, nowMs: number) {
  if (!access) return "permission_required";
  if (access.withdrawn) return "withdrawn";
  if (access.expiresAtMs <= nowMs) return "expired";
  if (!access.allowRetrieval) return "permission_required";
  return null;
}

// Scale before squaring so very large and subnormal finite values retain direction.
function normalize(vector: number[]) {
  let scale = 0;
  for (const value of vector) scale = Math.max(scale, Math.abs(value));
  if (scale === 0) return null;
  const scaled = vector.map((value) => value / scale);
  const norm = Math.sqrt(scaled.reduce((sum, value) => sum + value * value, 0));
  return scaled.map((value) => value / norm);
}

type Reason =
  | NonNullable<ReturnType<typeof denial>>
  | "invalid_input"
  | "duplicate_id"
  | "missing_query"
  | "dimension_mismatch"
  | "zero_vector";
function blocked(reason: Reason) {
  return { state: "blocked", reason } as const;
}

// Recompute from the current rights snapshot on every read. This pure fixture
// comparison neither persists vectors nor assigns incidents to clusters.
export function retrieveNeighbors(value: unknown) {
  const parsed = request.safeParse(value);
  if (!parsed.success) return blocked("invalid_input");
  const { queryId, nowMs, limit, batch, permissions } = parsed.data;
  const access = new Map(permissions.map((p) => [p.id, p]));
  const items = new Map(batch.items.map((entry) => [entry.id, entry]));
  if (access.size !== permissions.length || items.size !== batch.items.length)
    return blocked("duplicate_id");
  const reason = denial(access.get(queryId), nowMs);
  if (reason) return blocked(reason);
  const query = items.get(queryId);
  if (!query) return blocked("missing_query");
  if (query.vector.length !== query.space.dimensions)
    return blocked("dimension_mismatch");
  const direction = normalize(query.vector);
  if (!direction) return blocked("zero_vector");

  const neighbors: { id: string; similarity: number }[] = [];
  for (const candidate of items.values()) {
    if (
      candidate.id === queryId ||
      denial(access.get(candidate.id), nowMs) ||
      !sameSpace(query.space, candidate.space)
    )
      continue;
    if (candidate.vector.length !== query.space.dimensions)
      return blocked("dimension_mismatch");
    const unit = normalize(candidate.vector);
    if (!unit) return blocked("zero_vector");
    const score = unit.reduce(
      (sum, component, index) => sum + component * direction[index],
      0,
    );
    neighbors.push({
      id: candidate.id,
      similarity: Math.max(-1, Math.min(1, score)),
    });
  }
  // Use a locale-independent tie breaker so input order cannot change the cutoff.
  neighbors.sort(
    (a, b) =>
      b.similarity - a.similarity || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  return {
    state: "synthetic",
    queryId,
    space: query.space,
    neighbors: neighbors.slice(0, limit),
  } as const;
}
