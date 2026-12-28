import { expect, test } from "vitest";
import { retrieveNeighbors } from "../../../src/storage/retrieval/index.ts";
import { createInvalidation } from "../../../src/storage/invalidation/index.ts";

const one = "rev-demo-01",
  two = "rev-demo-02",
  three = "rev-demo-03";
const space = {
  provider: "demo",
  model: "encoder",
  version: "v1",
  preprocessing: "text-v1",
  dimensions: 2,
};
function revision(
  id: string,
  digit: string,
  vector: number[],
  model = "encoder",
) {
  return {
    id,
    fingerprint: digit.repeat(64),
    generation: 1,
    policyRevision: "p1",
    processorRevision: "proc1",
    schemaRevision: "schema1",
    expiresAtMs: 200,
    allowRetrieval: true,
    withdrawn: false,
    space: { ...space, model },
    vector,
  };
}
function fixture() {
  const revisions = [
    revision(one, "1", [0.6, 0.8]),
    revision(two, "2", [0, 1]),
    revision(three, "3", [1, 0]),
    revision("ind-1", "4", [1, 1], "other"),
    revision("ind-2", "5", [0, 1], "other"),
  ];
  const artifacts = [
    {
      id: "cache-a",
      kind: "cache",
      parents: [one, two, three],
      queryId: one,
      limit: 1,
      workKey: "work-a",
      neighborIds: [two],
    },
    { id: "statement-1", kind: "statement", parents: [one] },
    { id: "statement-2", kind: "statement", parents: [two] },
    { id: "cluster", kind: "cluster", parents: ["statement-1", "statement-2"] },
    { id: "draft", kind: "draft", parents: ["cluster", "statement-2"] },
    { id: "research", kind: "research", parents: ["draft"] },
    {
      id: "cache-b",
      kind: "cache",
      parents: ["ind-1", "ind-2"],
      queryId: "ind-1",
      limit: 1,
      workKey: "work-b",
      neighborIds: ["ind-2"],
    },
    { id: "draft-b", kind: "draft", parents: ["cache-b"] },
  ];
  const snapshot = { kind: "synthetic", revisions, artifacts };
  const current = {
    nowMs: 100,
    revisions: revisions.map((row) => {
      const { vector, ...rest } = row;
      expect(vector.length).toBe(row.space.dimensions);
      return structuredClone(rest);
    }),
  };
  return { snapshot, current };
}
function open({ snapshot, current }: ReturnType<typeof fixture>) {
  const index = createInvalidation(snapshot, () => current);
  if (index.state !== "ready") throw new Error(index.reason);
  return index;
}
function withdraw(
  row: ReturnType<typeof fixture>["current"]["revisions"][number],
) {
  row.withdrawn = true;
  row.generation++;
  return {
    eventId: "withdraw-" + row.id,
    kind: "withdrawal",
    revisionId: row.id,
    generation: row.generation,
  };
}

test("a stale B2 cache still contains 02 but B5 refuses reuse before event delivery or new work", () => {
  const f = fixture();
  const items = f.snapshot.revisions.map(({ id, space, vector }) => ({
    id,
    space,
    vector,
  }));
  const permissions = f.current.revisions.map(
    ({ id, withdrawn, expiresAtMs, allowRetrieval }) => ({
      id,
      withdrawn,
      expiresAtMs,
      allowRetrieval,
    }),
  );
  const stale = retrieveNeighbors({
    queryId: one,
    limit: 1,
    nowMs: 100,
    batch: { state: "synthetic", items, usage: null },
    permissions,
  });
  const index = open(f);
  expect(index.read("cache-a")).toMatchObject({ neighborIds: [two] });
  withdraw(f.current.revisions[1]);
  expect(stale).toMatchObject({ neighbors: [{ id: two }] });
  expect(index.read("cache-a")).toMatchObject({
    state: "blocked",
    reason: "withdrawn",
  });
});

type Index = ReturnType<typeof open>;
type Row = ReturnType<typeof fixture>["current"]["revisions"][number];
function apply(index: Index, event: unknown) {
  const result = index.apply(event);
  if (result.state !== "applied")
    throw new Error("expected applied event, received " + result.state);
  return result;
}
function keyFor(result: ReturnType<typeof apply>, id: string) {
  const plan = result.pending.find((p) => p.id === id);
  if (!plan) throw new Error("expected pending work");
  return plan.key;
}

test("withdrawal cancels the late response, retires a diamond once and leaves the other group intact", async () => {
  const f = fixture();
  const index = open(f);
  const before = index.read("cache-b");
  expect(before).toMatchObject({ neighborIds: ["ind-2"] });
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [two] });
  const late = Promise.withResolvers<string[]>();
  const completion = late.promise.then((ids) => index.complete("work-a", ids));
  const event = withdraw(f.current.revisions[1]);
  const first = apply(index, event);
  expect(first.invalidated).toEqual([
    "cache-a",
    "cluster",
    "draft",
    "research",
    two,
    "statement-2",
  ]);
  expect(first.cancelled).toEqual(["work-a"]);
  expect(first.blocked).toEqual([
    { id: two, reason: "no_permitted_source" },
    { id: "statement-2", reason: "no_permitted_source" },
  ]);
  expect(first.pending.map((p) => [p.id, p.inputIds])).toEqual([
    ["cache-a", [one, three]],
    ["cluster", [one]],
    ["draft", [one]],
    ["research", [one]],
  ]);
  expect(JSON.stringify(first.pending)).not.toContain(two);
  expect(JSON.stringify(first)).not.toMatch(/vector|fingerprint|excerpt/);
  expect(index.read("statement-1").state).toBe("synthetic");
  for (const id of first.invalidated)
    expect(index.read(id).state).toBe("blocked");
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  late.resolve([two]);
  expect(await completion).toEqual({
    state: "blocked",
    reason: "inactive_work",
  });
  expect(index.read("cache-a").state).toBe("blocked");
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  expect(index.apply(event)).toEqual({
    state: "duplicate",
    invalidated: [],
    cancelled: [],
    pending: [],
    blocked: [],
  });
  const key = keyFor(first, "draft");
  expect(index.checkIntent("draft", key)).toMatchObject({
    state: "pending",
    inputIds: [one],
  });
  const next = withdraw(f.current.revisions[0]);
  expect(index.checkIntent("draft", key)).toMatchObject({
    reason: "stale_intent",
  });
  const second = apply(index, next);
  expect(second.invalidated).toEqual([one, "statement-1"]);
  expect(second.pending).toEqual([]);
  expect(second.cancelled).toEqual([]);
  expect(second.blocked).toContainEqual({
    id: "draft",
    reason: "no_permitted_source",
  });
  expect(second.blocked).toContainEqual({
    id: "cache-a",
    reason: "query_blocked",
  });
  expect(index.neighbors("cache-a")).toMatchObject({
    state: "blocked",
    reason: "withdrawn",
  });
  expect(index.complete("work-b", ["ind-2"]).state).toBe("synthetic");
  expect(index.read("cache-b")).toEqual(before);
  expect(index.read("draft-b").state).toBe("synthetic");
});

test("permuting revisions, permissions, edges and artifacts leaves the plan and result unchanged", () => {
  const a = fixture(),
    b = fixture();
  b.snapshot.revisions.reverse();
  b.snapshot.artifacts.reverse().forEach((n) => n.parents.reverse());
  b.current.revisions.reverse();
  const left = open(a),
    right = open(b);
  expect(apply(left, withdraw(a.current.revisions[1]))).toEqual(
    apply(right, withdraw(b.current.revisions[3])),
  );
  expect(left.neighbors("cache-a")).toEqual(right.neighbors("cache-a"));
});

test("a withdrawal observed before delivery cannot be rolled back by a stale reader or later grant", () => {
  const f = fixture();
  const index = open(f);
  const old = structuredClone(f.current.revisions);
  const event = withdraw(f.current.revisions[1]);
  expect(index.complete("work-a", [two])).toMatchObject({
    reason: "withdrawn",
  });
  expect(index.read("draft")).toMatchObject({ reason: "withdrawn" });
  const fresh = f.current.revisions;
  f.current.revisions = old;
  expect(index.read("cache-a").state).toBe("blocked");
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  f.current.revisions = fresh;
  apply(index, event);
  old[1].generation = 4;
  f.current.revisions = old;
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  expect(index.apply(event).state).toBe("duplicate");
  expect(index.read("research").state).toBe("blocked");
});

test("expiry blocks at equality and clock rollback never exposes the old query", () => {
  const f = fixture();
  f.snapshot.revisions[0].expiresAtMs =
    f.current.revisions[0].expiresAtMs = 101;
  const index = open(f);
  const event = {
    eventId: "expiry",
    kind: "expiry",
    generation: 1,
    revisionId: one,
  };
  expect(index.apply(event)).toMatchObject({ reason: "event_mismatch" });
  expect(index.read("cache-a").state).toBe("synthetic");
  f.current.nowMs = 101;
  expect(index.neighbors("cache-a")).toMatchObject({ reason: "expired" });
  expect(apply(index, event).cancelled).toEqual(["work-a"]);
  f.current.nowMs = 50;
  expect(index.read("statement-1")).toMatchObject({ reason: "expired" });
  expect(index.neighbors("cache-b")).toMatchObject({ neighborIds: ["ind-2"] });
});

test("separate revocation drops the denied input before truncation", () => {
  const f = fixture();
  const index = open(f);
  Object.assign(f.current.revisions[1], {
    generation: 2,
    allowRetrieval: false,
    policyRevision: "p2",
  });
  expect(index.complete("work-a", [two])).toMatchObject({
    reason: "permission_required",
  });
  const result = apply(index, {
    eventId: "revoke",
    kind: "revocation",
    generation: 2,
    revisionId: two,
  });
  expect(result.pending.every((p) => !p.inputIds.includes(two))).toBe(true);
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
});

function correct(row: Row) {
  row.fingerprint = "b".repeat(64);
  row.generation++;
  return {
    eventId: "correct",
    revisionId: row.id,
    generation: row.generation,
    kind: "correction",
  };
}
function batch(row: Row, vector = [0, 1]) {
  return {
    state: "synthetic",
    items: [{ id: row.id, space: row.space, vector }],
    usage: null,
  };
}

test("correction retires old dependencies until a matching new embedding arrives", () => {
  const f = fixture();
  const index = open(f);
  const row = f.current.revisions[1];
  const event = correct(row);
  expect(index.read("draft")).toMatchObject({ reason: "stale_dependency" });
  expect(index.complete("work-a", [two]).state).toBe("blocked");
  const result = apply(index, event);
  const key = keyFor(result, two);
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  expect(index.acceptEmbedding("obsolete", batch(row))).toMatchObject({
    reason: "stale_embedding",
  });
  expect(index.acceptEmbedding(key, batch(row)).state).toBe("synthetic");
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [two] });
  expect(index.read("cache-a").state).toBe("blocked");
  expect(index.read("cluster").state).toBe("blocked");
  expect(index.acceptEmbedding(key, batch(row))).toMatchObject({
    reason: "stale_embedding",
  });
  expect(index.apply(event).state).toBe("duplicate");
});

test("corrected query cannot search with the old vector and expiry supersedes a pending correction", () => {
  const f = fixture();
  const index = open(f);
  const row = f.current.revisions[0];
  const result = apply(index, correct(row));
  const key = keyFor(result, one);
  expect(index.neighbors("cache-a")).toMatchObject({
    reason: "embedding_required",
  });
  f.current.nowMs = row.expiresAtMs;
  expect(index.acceptEmbedding(key, batch(row))).toMatchObject({
    reason: "stale_embedding",
  });
  const expiry = apply(index, {
    eventId: "expiry",
    kind: "expiry",
    generation: row.generation,
    revisionId: one,
  });
  expect(expiry.pending).toEqual([]);
  expect(expiry.invalidated).toEqual([]);
});

test.each([
  { provider: "other" },
  { model: "different" },
  { version: "v2" },
  { preprocessing: "text-v2" },
  { dimensions: 3 },
])(
  "changed space %j requires a compatible embedding and never mixes spaces",
  (change) => {
    const f = fixture();
    const index = open(f);
    const row = f.current.revisions[1];
    const old = batch(row);
    row.space = { ...row.space, ...change };
    row.generation++;
    const result = apply(index, {
      eventId: "upgrade",
      revisionId: two,
      kind: "processor_change",
      generation: 2,
    });
    const key = keyFor(result, two);
    expect(index.acceptEmbedding(key, old)).toMatchObject({
      reason: "space_mismatch",
    });
    expect(result.pending.find((p) => p.id === "cache-a")?.inputIds).toEqual([
      one,
      three,
    ]);
    const vector = Array(row.space.dimensions).fill(1);
    expect(index.acceptEmbedding(key, batch(row, vector)).state).toBe(
      "synthetic",
    );
    expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
    expect(index.read("cache-b")).toMatchObject({ neighborIds: ["ind-2"] });
  },
);

test.each([
  "policyRevision",
  "processorRevision",
  "schemaRevision",
  "fingerprint",
] as const)(
  "recomputation identity includes %s independently of event delivery",
  (field) => {
    function plan(altered: boolean) {
      const f = fixture();
      const index = open(f);
      const row = f.current.revisions[1];
      const event = correct(row);
      if (altered) row[field] = "d".repeat(64);
      return keyFor(apply(index, event), "draft");
    }
    expect(plan(false)).not.toBe(plan(true));
  },
);

test.each([
  [
    "duplicate revision",
    (f: ReturnType<typeof fixture>) =>
      f.snapshot.revisions.push(f.snapshot.revisions[0]),
    "duplicate_id",
  ],
  [
    "duplicate artifact",
    (f) => f.snapshot.artifacts.push(f.snapshot.artifacts[2]),
    "duplicate_id",
  ],
  ["ID collision", (f) => (f.snapshot.artifacts[0].id = one), "duplicate_id"],
  [
    "work key collision",
    (f) => (f.snapshot.artifacts[0].workKey = "work-b"),
    "duplicate_id",
  ],
  [
    "repeated parent",
    (f) => (f.snapshot.artifacts[1].parents = [one, one]),
    "invalid_graph",
  ],
  [
    "self edge",
    (f) => (f.snapshot.artifacts[1].parents = ["statement-1"]),
    "invalid_graph",
  ],
  [
    "cycle",
    (f) => (f.snapshot.artifacts[1].parents = ["research"]),
    "invalid_graph",
  ],
  [
    "dangling edge",
    (f) => (f.snapshot.artifacts[2].parents = ["missing"]),
    "invalid_graph",
  ],
  [
    "empty parents",
    (f) => (f.snapshot.artifacts[2].parents = []),
    "invalid_snapshot",
  ],
  [
    "missing query dependency",
    (f) => (f.snapshot.artifacts[0].parents = [two]),
    "invalid_graph",
  ],
  [
    "non-revision cache input",
    (f) => (f.snapshot.artifacts[0].parents = [one, "cluster"]),
    "invalid_graph",
  ],
  [
    "undeclared neighbor",
    (f) => (f.snapshot.artifacts[0].neighborIds = ["ind-2"]),
    "invalid_cache",
  ],
  [
    "bad fingerprint",
    (f) => (f.snapshot.revisions[0].fingerprint = "bad"),
    "invalid_snapshot",
  ],
  [
    "zero vector",
    (f) => (f.snapshot.revisions[0].vector = [0, 0]),
    "invalid_snapshot",
  ],
  [
    "wrong dimension",
    (f) => (f.snapshot.revisions[0].vector = [1]),
    "invalid_snapshot",
  ],
  [
    "oversize snapshot",
    (f) => (f.snapshot.revisions = Array(129).fill(f.snapshot.revisions[0])),
    "invalid_snapshot",
  ],
  [
    "oversize graph",
    (f) => (f.snapshot.artifacts = Array(513).fill(f.snapshot.artifacts[0])),
    "invalid_snapshot",
  ],
  [
    "unknown content",
    (f) => Object.assign(f.snapshot.artifacts[1], { excerpt: "must not leak" }),
    "invalid_snapshot",
  ],
  [
    "unsafe identifier",
    (f) => (f.snapshot.artifacts[3].id = "unsafe\nvalue"),
    "invalid_snapshot",
  ],
] as [string, (f: ReturnType<typeof fixture>) => unknown, string][])(
  "rejects %s without returning partial state",
  (_, change, reason) => {
    const f = fixture();
    change(f);
    expect(createInvalidation(f.snapshot, () => f.current)).toEqual({
      state: "blocked",
      reason,
    });
  },
);

test("cache content must match fresh ranking and cannot replace a missing neighbor", () => {
  const f = fixture();
  f.snapshot.artifacts[0].neighborIds = [three];
  const index = open(f);
  expect(index.read("cache-a")).toMatchObject({ reason: "invalid_cache" });
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [two] });
});

test("conflicting event retries, stale generations and unsupported causes do not schedule more work", () => {
  const f = fixture();
  const index = open(f);
  expect(
    index.apply({
      eventId: "event",
      revisionId: two,
      kind: "withdrawal",
      generation: 1,
    }),
  ).toMatchObject({ reason: "event_mismatch" });
  expect(
    index.apply({
      eventId: "event",
      revisionId: two,
      kind: "remove",
      generation: 1,
    }),
  ).toMatchObject({ reason: "invalid_event" });
  const event = withdraw(f.current.revisions[1]);
  expect(index.apply({ ...event, generation: 1 })).toMatchObject({
    reason: "stale_generation",
  });
  apply(index, event);
  expect(index.apply({ ...event, revisionId: one })).toMatchObject({
    reason: "event_conflict",
  });
  expect(index.apply({ ...event, eventId: "delivery-2" })).toMatchObject({
    reason: "stale_generation",
  });
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
});

test("missing state hides dependents and a missing query cannot be inferred from cache", () => {
  const f = fixture();
  const index = open(f);
  f.current.revisions.splice(1, 1);
  expect(index.read("draft")).toMatchObject({ reason: "missing_state" });
  expect(index.complete("work-a", [two])).toMatchObject({
    reason: "missing_state",
  });
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  f.current.revisions.shift();
  expect(index.neighbors("cache-a")).toMatchObject({ reason: "missing_state" });
  expect(index.read("draft-b").state).toBe("synthetic");
});

test("permission reader exceptions are contained and conflicting current IDs deny access", () => {
  const f = fixture();
  const index = createInvalidation(f.snapshot, () => {
    throw new Error("raw private details");
  });
  if (index.state !== "ready") throw new Error("setup");
  expect(index.read("cache-a")).toEqual({
    state: "blocked",
    reason: "missing_state",
  });
  const duplicate = open(f);
  f.current.revisions.push(f.current.revisions[0]);
  expect(duplicate.read("statement-1")).toEqual({
    state: "blocked",
    reason: "missing_state",
  });
});

test("rejects untrusted replacement vectors and cannot complete twice", () => {
  const f = fixture();
  const index = open(f);
  const row = f.current.revisions[1];
  const key = keyFor(apply(index, correct(row)), two);
  for (const vector of [[0, 0], [NaN, 1], [], [Infinity, 1]])
    expect(index.acceptEmbedding(key, batch(row, vector))).toMatchObject({
      reason: "invalid_embedding",
    });
  expect(index.acceptEmbedding(key, batch(row, [1]))).toMatchObject({
    reason: "space_mismatch",
  });
  expect(
    index.acceptEmbedding(key, batch(f.current.revisions[2])),
  ).toMatchObject({ reason: "stale_embedding" });
  expect(index.acceptEmbedding(key, batch(row)).state).toBe("synthetic");
  expect(index.complete("work-b", ["wrong"])).toMatchObject({
    reason: "invalid_output",
  });
  expect(index.complete("work-b", ["ind-2"]).state).toBe("synthetic");
  expect(index.complete("work-b", ["ind-2"])).toMatchObject({
    reason: "inactive_work",
  });
});

test("newer processor generation cancels the old intent even before event delivery", () => {
  const f = fixture();
  const index = open(f);
  const row = f.current.revisions[1];
  const first = apply(index, correct(row));
  const superseded = keyFor(first, two);
  const old = structuredClone(row);
  row.generation++;
  row.processorRevision = "proc2";
  expect(index.acceptEmbedding(superseded, batch(row))).toMatchObject({
    reason: "stale_embedding",
  });
  const next = apply(index, {
    eventId: "processor2",
    generation: 3,
    revisionId: two,
    kind: "processor_change",
  });
  expect(next.invalidated).toEqual([]);
  expect(next.cancelled).toEqual([]);
  const key = keyFor(next, two);
  expect(key).not.toBe(superseded);
  f.current.revisions[1] = old;
  expect(index.acceptEmbedding(superseded, batch(old))).toMatchObject({
    reason: "stale_embedding",
  });
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  f.current.revisions[1] = row;
  expect(index.acceptEmbedding(key, batch(row)).state).toBe("synthetic");
});

test("changing caller-owned snapshots and result arrays does not change dependency state", () => {
  const f = fixture();
  const index = open(f);
  f.snapshot.artifacts[0].parents.length = 0;
  f.snapshot.revisions[1].vector = [-1, 0];
  const result = index.neighbors("cache-a");
  if (result.state === "synthetic") result.neighborIds.length = 0;
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [two] });
  const change = apply(index, withdraw(f.current.revisions[1]));
  expect(change.cancelled).toEqual(["work-a"]);
});

test("an event arriving ahead of its rights snapshot fences stale reads and late work immediately", () => {
  const f = fixture();
  const index = open(f);
  const updated = structuredClone(f.current.revisions[1]);
  const event = withdraw(updated);
  expect(index.apply(event).state).toBe("blocked");
  expect(index.read("cache-a").state).toBe("blocked");
  expect(index.complete("work-a", [two]).state).toBe("blocked");
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  expect(index.apply({ ...event, revisionId: one })).toMatchObject({
    reason: "event_conflict",
  });
  expect(index.read("statement-1").state).toBe("synthetic");
  f.current.revisions[1] = updated;
  expect(apply(index, event).cancelled).toEqual(["work-a"]);
  expect(index.apply(event).state).toBe("duplicate");
});

test("an ambiguous generation cannot revive cached work on a subsequent old snapshot", () => {
  const f = fixture();
  const index = open(f);
  const row = f.current.revisions[1];
  const original = row.fingerprint;
  row.fingerprint = "a".repeat(64);
  expect(index.read("cache-a").state).toBe("blocked");
  row.fingerprint = original;
  expect(index.read("cache-a").state).toBe("blocked");
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [three] });
  const next = apply(index, correct(row));
  expect(index.acceptEmbedding(keyFor(next, two), batch(row)).state).toBe(
    "synthetic",
  );
  expect(index.neighbors("cache-a")).toMatchObject({ neighborIds: [two] });
});
