import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { embeddingBatch } from "../../providers/validation/index.ts";
import { retrieveNeighbors } from "../retrieval/index.ts";

const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/);
const count = z.int().nonnegative();
const space = z.strictObject({
  provider: id,
  model: id,
  version: id,
  preprocessing: id,
  dimensions: z.int().min(1).max(4096),
});
const revision = z.strictObject({
  id,
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  generation: count,
  policyRevision: id,
  processorRevision: id,
  schemaRevision: id,
  allowRetrieval: z.boolean(),
  withdrawn: z.boolean(),
  expiresAtMs: count,
  space,
});
type Revision = z.infer<typeof revision>;
const vector = z
  .array(z.number().finite())
  .min(1)
  .max(4096)
  .refine((v) => v.some((x) => x !== 0));
const embedded = revision
  .extend({ vector })
  .refine((r) => r.vector.length === r.space.dimensions);
const parents = z.array(id).min(1).max(128);
const artifact = z.discriminatedUnion("kind", [
  z.strictObject({
    id,
    kind: z.enum(["statement", "cluster", "draft", "research"]),
    parents,
  }),
  z.strictObject({
    id,
    kind: z.literal("cache"),
    parents,
    queryId: id,
    limit: z.int().min(1).max(10),
    workKey: id,
    neighborIds: z.array(id).max(10),
  }),
]);
type Artifact = z.infer<typeof artifact>;
type Cache = Extract<Artifact, { kind: "cache" }>;
const snapshotSchema = z.strictObject({
  kind: z.literal("synthetic"),
  revisions: z.array(embedded).min(1).max(128),
  artifacts: z.array(artifact).max(512),
});
const currentSchema = z.strictObject({
  nowMs: count,
  revisions: z.array(revision).max(128),
});
const changeSchema = z.strictObject({
  eventId: id,
  revisionId: id,
  generation: count,
  kind: z.enum([
    "withdrawal",
    "expiry",
    "revocation",
    "correction",
    "processor_change",
  ]),
});
type Change = z.infer<typeof changeSchema>;
const replacement = embeddingBatch.extend({
  state: z.literal("synthetic"),
  items: z.tuple([z.strictObject({ id, space, vector })]),
});
const keyOf = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const blocked = (reason: string) => ({ state: "blocked", reason }) as const;
const distinct = (values: string[]) => new Set(values).size === values.length;

function denial(row: Revision, nowMs: number) {
  if (row.withdrawn) return "withdrawn";
  if (row.expiresAtMs <= nowMs) return "expired";
  if (!row.allowRetrieval) return "permission_required";
  return null;
}

// Resolve each artifact to its unique source IDs once. A pass without progress
// leaves a cycle or an unknown parent. Neither yields a partial projection.
function dependencies(ids: string[], artifacts: Artifact[]) {
  const roots = new Map(ids.map((id) => [id, [id]]));
  const unresolved = new Set(artifacts);
  while (unresolved.size) {
    const before = unresolved.size;
    for (const node of unresolved) {
      if (!distinct(node.parents)) return null;
      if (
        node.kind === "cache" &&
        (!node.parents.includes(node.queryId) ||
          node.parents.some((p) => !ids.includes(p)))
      )
        return null;
      if (node.parents.some((parent) => !roots.has(parent))) continue;
      roots.set(
        node.id,
        [
          ...new Set(node.parents.flatMap((parent) => roots.get(parent)!)),
        ].sort(),
      );
      unresolved.delete(node);
    }
    if (before === unresolved.size) return null;
  }
  return roots;
}

type Stored = { pinned: Revision; vector: number[] };
type View = { nowMs: number; rows: Map<string, Revision> };
function rank(cache: Cache, view: View, embeddings: Map<string, Stored>) {
  const items = [];
  const permissions = [];
  for (const id of cache.parents) {
    const row = view.rows.get(id);
    const stored = embeddings.get(id);
    const reason = !row ? "missing_state" : denial(row, view.nowMs);
    if (!row || reason || !stored || !isDeepStrictEqual(row, stored.pinned)) {
      if (id === cache.queryId) return blocked(reason ?? "embedding_required");
      continue;
    }
    items.push({ id, space: row.space, vector: stored.vector });
    permissions.push({
      id,
      withdrawn: row.withdrawn,
      allowRetrieval: row.allowRetrieval,
      expiresAtMs: row.expiresAtMs,
    });
  }
  const result = retrieveNeighbors({
    queryId: cache.queryId,
    limit: cache.limit,
    nowMs: view.nowMs,
    batch: { state: "synthetic", items, usage: null },
    permissions,
  });
  if (result.state === "blocked") return result;
  return {
    state: "synthetic",
    id: cache.id,
    neighborIds: result.neighbors.map((n) => n.id),
  } as const;
}

function matches(
  change: Change,
  before: Revision,
  row: Revision,
  nowMs: number,
) {
  switch (change.kind) {
    case "withdrawal":
      return row.withdrawn;
    case "expiry":
      return row.expiresAtMs <= nowMs;
    case "revocation":
      return !row.allowRetrieval;
    case "correction":
      return row.fingerprint !== before.fingerprint;
    case "processor_change":
      return (
        row.processorRevision !== before.processorRevision ||
        row.schemaRevision !== before.schemaRevision ||
        !isDeepStrictEqual(row.space, before.space)
      );
  }
}

// One bounded, synthetic generation ledger. Never expose stored vectors or
// source text. B4 work keys and A-owned artifact IDs are opaque identifiers.
export function createInvalidation(value: unknown, readCurrent: () => unknown) {
  const parsed = snapshotSchema.safeParse(value);
  if (!parsed.success) return blocked("invalid_snapshot");
  const { revisions, artifacts } = parsed.data;
  const ids = revisions.map((r) => r.id);
  const caches = artifacts.filter((a) => a.kind === "cache");
  if (
    !distinct([
      ...ids,
      ...artifacts.map((a) => a.id),
      ...caches.map((c) => c.workKey),
    ])
  )
    return blocked("duplicate_id");
  const graph = dependencies(ids, artifacts);
  if (!graph) return blocked("invalid_graph");
  const roots = graph;
  const original = new Map<string, Revision>();
  const embeddings = new Map<string, Stored>();
  for (const { vector, ...pinned } of revisions) {
    original.set(pinned.id, pinned);
    embeddings.set(pinned.id, { pinned, vector });
  }
  const nodes = new Map(artifacts.map((a) => [a.id, a]));
  const cached = new Map<string, string[]>();
  const active = new Map<string, Cache>();
  for (const cache of caches) {
    if (
      !distinct(cache.neighborIds) ||
      cache.neighborIds.length > cache.limit ||
      cache.neighborIds.some(
        (id) => id === cache.queryId || !cache.parents.includes(id),
      )
    )
      return blocked("invalid_cache");
    cached.set(cache.id, cache.neighborIds);
    active.set(cache.workKey, cache);
  }

  // Observing a newer policy or a denial fences older snapshots immediately,
  // even when the corresponding event has not been delivered yet.
  const latest = new Map(original);
  const tombstones = new Map<string, string>();
  const minimumGeneration = new Map<string, number>();
  for (const row of original.values()) {
    const reason = denial(row, 0);
    if (reason) tombstones.set(row.id, reason);
  }
  let clock = 0;
  function inspect(): View | null {
    let raw;
    try {
      raw = readCurrent();
    } catch {
      return null;
    }
    const result = currentSchema.safeParse(raw);
    if (!result.success) return null;
    const { nowMs, revisions } = result.data;
    if (!distinct(revisions.map((r) => r.id))) return null;
    clock = Math.max(clock, nowMs);
    const rows = new Map<string, Revision>();
    for (const row of revisions) {
      const prev = latest.get(row.id);
      if (!prev || row.generation < prev.generation) continue;
      const reason = denial(row, clock);
      if (reason) tombstones.set(row.id, reason);
      if (row.generation < (minimumGeneration.get(row.id) ?? 0)) continue;
      if (
        row.generation === prev.generation &&
        !isDeepStrictEqual(prev, row) &&
        !reason
      ) {
        // Two incompatible versions at the same generation are both unsafe.
        minimumGeneration.set(row.id, row.generation + 1);
        continue;
      }
      latest.set(row.id, row);
      rows.set(row.id, row);
    }
    return { nowMs: clock, rows };
  }

  const retired = new Set<string>();
  function read(id: string) {
    const sources = roots.get(id);
    if (!sources) return blocked("unknown_id");
    const view = inspect();
    if (!view) return blocked("missing_state");
    for (const source of sources) {
      const row = view.rows.get(source);
      if (tombstones.has(source)) return blocked(tombstones.get(source)!);
      if (!row) return blocked("missing_state");
      if (!isDeepStrictEqual(row, original.get(source)))
        return blocked("stale_dependency");
    }
    if (retired.has(id)) return blocked("invalidated");
    const neighbors = cached.get(id);
    const node = nodes.get(id);
    if (node?.kind === "cache") {
      const expected = rank(node, view, embeddings);
      if (
        expected.state !== "synthetic" ||
        !isDeepStrictEqual(neighbors, expected.neighborIds)
      )
        return blocked("invalid_cache");
      return expected;
    }
    return { state: "synthetic", id } as const;
  }

  function neighbors(cacheId: string) {
    const node = nodes.get(cacheId);
    if (node?.kind !== "cache") return blocked("unknown_cache");
    const view = inspect();
    if (!view) return blocked("missing_state");
    for (const id of tombstones.keys()) {
      if (id === node.queryId) return blocked(tombstones.get(id)!);
      view.rows.delete(id);
    }
    return rank(node, view, embeddings);
  }

  function complete(workKey: string, output: unknown) {
    const cache = active.get(workKey);
    if (!cache) return blocked("inactive_work");
    const eligible = read(cache.id);
    if (eligible.state === "blocked") return eligible;
    const result = z.array(id).max(10).safeParse(output);
    if (
      !result.success ||
      !isDeepStrictEqual(result.data, cached.get(cache.id))
    )
      return blocked("invalid_output");
    active.delete(workKey);
    cached.set(cache.id, result.data);
    return { state: "synthetic", id: cache.id } as const;
  }

  const seen = new Map<string, Change>();
  const waiting = new Map<string, Change>();
  const baseline = new Map(original);
  const lastEvent = new Map<string, Change>();
  const planned = new Map<string, string>();
  function permitted(view: View, id: string) {
    return view.rows.has(id) && !tombstones.has(id);
  }
  function intent(target: string, inputs: Revision[]) {
    const node = nodes.get(target);
    const operation =
      node?.kind === "cache"
        ? [node.kind, node.queryId, node.limit]
        : (node?.kind ?? "embedding");
    return keyOf(["b5-v1", target, operation, inputs]);
  }
  function currentInputs(view: View, target: string) {
    const node = nodes.get(target);
    const inputs = roots
      .get(target)!
      .filter((id) => permitted(view, id))
      .map((id) => view.rows.get(id)!);
    if (node?.kind !== "cache") return inputs;
    if (!permitted(view, node.queryId)) return [];
    const query = view.rows.get(node.queryId)!;
    return inputs.filter((row) => isDeepStrictEqual(row.space, query.space));
  }
  function checkIntent(target: string, key: string) {
    if (!planned.has(target) || planned.get(target) !== key)
      return blocked("stale_intent");
    const view = inspect();
    if (!view) return blocked("missing_state");
    const inputs = currentInputs(view, target);
    if (!inputs.length || intent(target, inputs) !== key)
      return blocked("stale_intent");
    return {
      state: "pending",
      id: target,
      inputIds: inputs.map((row) => row.id),
    } as const;
  }
  function apply(value: unknown) {
    const parsed = changeSchema.safeParse(value);
    if (!parsed.success) return blocked("invalid_event");
    const change = parsed.data;
    const { eventId, revisionId, generation, kind } = change;
    const previous = seen.get(eventId);
    if (previous) {
      if (!isDeepStrictEqual(previous, change))
        return blocked("event_conflict");
      return {
        state: "duplicate",
        invalidated: [],
        cancelled: [],
        pending: [],
        blocked: [],
      } as const;
    }
    const deferred = waiting.get(eventId);
    if (deferred && !isDeepStrictEqual(deferred, change))
      return blocked("event_conflict");
    const before = baseline.get(revisionId);
    if (!before) return blocked("unknown_id");
    // A notification can outrun the reader. It can restrict access right
    // away, but only matching trusted state can authorize new work.
    if (generation > latest.get(revisionId)!.generation)
      minimumGeneration.set(
        revisionId,
        Math.max(generation, minimumGeneration.get(revisionId) ?? 0),
      );
    if (!deferred && seen.size + waiting.size >= 512)
      return blocked("event_limit");
    const view = inspect();
    const row = view?.rows.get(revisionId);
    if (!view || !row) {
      waiting.set(eventId, change);
      return blocked("missing_state");
    }
    const last = lastEvent.get(revisionId);
    // Expiry is driven by the clock, even if no generation changed since a correction.
    if (
      row.generation !== generation ||
      generation < before.generation ||
      (generation === last?.generation &&
        (kind !== "expiry" || last.kind === "expiry"))
    )
      return blocked("stale_generation");
    if (!matches(change, before, row, view.nowMs))
      return blocked("event_mismatch");
    waiting.delete(eventId);
    seen.set(eventId, change);
    lastEvent.set(revisionId, change);
    baseline.set(revisionId, row);
    embeddings.delete(revisionId);

    const invalidated: string[] = [];
    const cancelled: string[] = [];
    const pending: {
      id: string;
      key: string;
      inputIds: string[];
      reason: "embedding_required" | "recompute";
    }[] = [];
    const denied: { id: string; reason: string }[] = [];
    const affected = [...roots.keys()]
      .filter((id) => roots.get(id)!.includes(revisionId))
      .sort();
    for (const target of affected) {
      if (!retired.has(target)) {
        retired.add(target);
        invalidated.push(target);
      }
      const node = nodes.get(target);
      if (node?.kind === "cache") {
        cached.delete(target);
        if (active.delete(node.workKey)) cancelled.push(node.workKey);
      }
      const inputs = currentInputs(view, target);
      if (!inputs.length) {
        planned.delete(target);
        denied.push({
          id: target,
          reason:
            node?.kind === "cache" ? "query_blocked" : "no_permitted_source",
        });
        continue;
      }
      const key = intent(target, inputs);
      if (planned.get(target) === key) continue;
      planned.set(target, key);
      pending.push({
        id: target,
        key,
        inputIds: inputs.map((i) => i.id),
        reason: node ? "recompute" : "embedding_required",
      });
    }
    return {
      state: "applied",
      reason: kind,
      invalidated,
      cancelled: cancelled.sort(),
      pending,
      blocked: denied,
    } as const;
  }

  // Only the exact single-row synthetic B1 result for a pending generation
  // may re-enter B2. Superseded A-owned artifacts stay retired.
  function acceptEmbedding(key: string, value: unknown) {
    const parsed = replacement.safeParse(value);
    if (!parsed.success) return blocked("invalid_embedding");
    const [item] = parsed.data.items;
    const row = inspect()?.rows.get(item.id);
    if (
      !row ||
      tombstones.has(item.id) ||
      planned.get(item.id) !== key ||
      intent(item.id, [row]) !== key
    )
      return blocked("stale_embedding");
    if (
      !isDeepStrictEqual(row.space, item.space) ||
      item.vector.length !== row.space.dimensions
    )
      return blocked("space_mismatch");
    embeddings.set(row.id, { pinned: row, vector: item.vector });
    planned.delete(row.id);
    return { state: "synthetic", id: row.id } as const;
  }

  return {
    state: "ready",
    read,
    neighbors,
    apply,
    checkIntent,
    complete,
    acceptEmbedding,
  } as const;
}
