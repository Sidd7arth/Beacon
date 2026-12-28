import { expect, test } from "vitest";
import { validateEmbeddings } from "../../../src/providers/validation/index.ts";
import { retrieveNeighbors } from "../../../src/storage/retrieval/index.ts";

const space = {
  provider: "demo",
  model: "encoder",
  version: "v1",
  preprocessing: "text-v1",
  dimensions: 2,
};
const queryId = "rev-demo-01";
function item(id: string, vector: number[]) {
  return { id, space, vector };
}
const query = item(queryId, [0.6, 0.8]);
const near = item("rev-demo-02", [0, 1]);
const other = item("rev-demo-03", [1, 0]);

function permission({ id }: { id: string }) {
  return { id, allowRetrieval: true, withdrawn: false, expiresAtMs: 200 };
}
function request(items = [query, near, other]) {
  return {
    queryId,
    nowMs: 100,
    batch: { state: "synthetic", items, usage: null },
    permissions: items.map(permission),
  };
}

test("B1 synthetic embeddings produce review suggestions without disclosing vectors", () => {
  const context = request();
  const batch = validateEmbeddings(
    {
      agent: "grouping",
      operation: "embedding",
      mode: "local_only",
      nowMs: 50,
      deadlineMs: 80,
      remainingCalls: 1,
      inputs: context.batch.items.map(({ id }) => ({
        id,
        withdrawn: false,
        expiresAtMs: 200,
        inference: false,
        embedding: true,
        hostedProviders: [],
      })),
      assignments: [
        {
          ...space,
          agent: "grouping",
          operation: "embedding",
          location: "local",
          available: true,
          credentialsReady: true,
          loadedVersion: "v1",
          expiresAtMs: 200,
          maximumMinor: 0,
        },
      ],
    },
    { items: context.batch.items, usage: null },
  );
  expect(batch.state).toBe("synthetic");
  expect(retrieveNeighbors({ ...context, batch })).toEqual({
    state: "synthetic",
    queryId,
    space,
    neighbors: [
      { id: near.id, similarity: expect.closeTo(0.8, 14) },
      { id: other.id, similarity: expect.closeTo(0.6, 14) },
    ],
  });
});
test("withdrawal takes effect on replay of the original batch, before limiting results", () => {
  const original = { ...request(), limit: 1 };
  expect(retrieveNeighbors(original)).toMatchObject({
    neighbors: [{ id: near.id }],
  });
  const withdrawn = {
    ...original,
    permissions: original.permissions.map((p) => ({
      ...p,
      withdrawn: p.id === near.id,
    })),
  };
  const result = retrieveNeighbors(withdrawn);
  expect(result).toMatchObject({ neighbors: [{ id: other.id }] });
  expect(retrieveNeighbors(withdrawn)).toEqual(result);
  expect(withdrawn.batch.items).toEqual([query, near, other]);
});

test("only an active query with explicit retrieval rights can search", () => {
  const context = request();
  const rights = permission(query);
  for (const [change, reason] of [
    [{ expiresAtMs: 100 }, "expired"],
    [{ withdrawn: true }, "withdrawn"],
    [{ allowRetrieval: false }, "permission_required"],
  ] as const) {
    expect(
      retrieveNeighbors({
        ...context,
        permissions: [{ ...rights, ...change }, permission(near)],
      }),
    ).toEqual({ state: "blocked", reason });
  }
  expect(
    retrieveNeighbors({ ...context, permissions: [permission(near)] }),
  ).toEqual({ state: "blocked", reason: "permission_required" });
  expect(
    retrieveNeighbors({ ...request([near]), permissions: context.permissions }),
  ).toEqual({ state: "blocked", reason: "missing_query" });
});

test("withdrawn, expired, denied and unreviewed candidates cannot appear or leak counts", () => {
  const fixture = request([
    query,
    near,
    other,
    item("denied", [1, 1]),
    item("unknown", [1, 1]),
  ]);
  expect(
    retrieveNeighbors({
      ...fixture,
      permissions: [
        permission(query),
        { ...permission(near), withdrawn: true },
        { ...permission(other), expiresAtMs: 100 },
        { ...permission({ id: "denied" }), allowRetrieval: false },
      ],
    }),
  ).toEqual({ state: "synthetic", queryId, space, neighbors: [] });
});

test.each([
  ["provider", { provider: "other" }],
  ["model", { model: "other" }],
  ["version", { version: "v2" }],
  ["preprocessing", { preprocessing: "v2" }],
  ["dimensions", { dimensions: 3 }],
])("excludes candidates that differ in %s before comparison", (_, change) => {
  const mixed = {
    ...near,
    space: { ...space, ...change },
    vector: "dimensions" in change ? [1, 2, 3] : query.vector,
  };
  expect(retrieveNeighbors(request([query, mixed, other]))).toMatchObject({
    neighbors: [{ id: other.id }],
  });
});

test("input and rights order do not change a tied top ten and the query excludes itself", () => {
  const copies = Array.from({ length: 12 }, (_, i) =>
    item("copy-" + String(i).padStart(2, "0"), [3, 4]),
  );
  const context = request([query, ...copies]);
  const replay = request([...copies].reverse().concat(query));
  const result = retrieveNeighbors(context);
  expect(result).toEqual(retrieveNeighbors(replay));
  expect(result).toMatchObject({
    neighbors: copies
      .slice(0, 10)
      .map(({ id }) => ({ id, similarity: expect.closeTo(1, 14) })),
  });
});

test("cosine compares directions even at numeric extremes and retains negative similarities", () => {
  const result = retrieveNeighbors(
    request([
      item(queryId, [Number.MAX_VALUE, 0]),
      item("opposite", [-1, 0]),
      item("tiny", [Number.MIN_VALUE, 0]),
      item("orthogonal", [0, 1]),
      item("diagonal", [Number.MAX_VALUE, Number.MAX_VALUE]),
    ]),
  );
  expect(result).toMatchObject({
    neighbors: [
      { id: "tiny", similarity: 1 },
      { id: "diagonal", similarity: expect.closeTo(Math.SQRT1_2, 14) },
      { id: "orthogonal", similarity: 0 },
      { id: "opposite", similarity: -1 },
    ],
  });
});

test("duplicate vectors or conflicting rights for one revision cannot override a withdrawal", () => {
  const duplicate = request([query, near, { ...near, vector: [1, 0] }]);
  const original = request();
  for (const input of [
    { ...duplicate, permissions: original.permissions },
    {
      ...original,
      permissions: [
        { ...permission(near), withdrawn: true },
        ...original.permissions,
      ],
    },
  ]) {
    expect(retrieveNeighbors(input)).toEqual({
      state: "blocked",
      reason: "duplicate_id",
    });
  }
});

test.each([
  ["zero_vector", [0, -0]],
  ["dimension_mismatch", [1]],
  ["dimension_mismatch", [1, 2, 3]],
  ["invalid_input", [NaN, 0]],
  ["invalid_input", [0, Infinity]],
  ["invalid_input", [1, "2"]],
])(
  "invalid query or eligible vector blocks the whole result with %s (case %#)",
  (reason, vector) => {
    for (const target of [query, near]) {
      const fixture = request();
      const items = fixture.batch.items.map((row) =>
        row.id === target.id ? { ...row, vector } : row,
      );
      expect(
        retrieveNeighbors({ ...fixture, batch: { ...fixture.batch, items } }),
      ).toEqual({ state: "blocked", reason });
    }
  },
);

test("rejects non-synthetic results, undeclared fields, invalid clocks and oversized batches", () => {
  const fixture = request();
  const oversize = request([
    query,
    ...Array.from({ length: 128 }, (_, i) => item("copy-" + i, [3, 4])),
  ]);
  for (const invalid of [
    null,
    {},
    oversize,
    { ...fixture, nowMs: NaN },
    { ...fixture, nowMs: -1 },
    { ...fixture, batch: { ...fixture.batch, state: "verified" } },
    { ...fixture, batch: { ...fixture.batch, verified: true } },
    {
      ...fixture,
      permissions: [{ ...permission(query), allowRetrieval: "yes" }],
    },
    { ...fixture, limit: 0 },
    { ...fixture, limit: 11 },
    { ...fixture, limit: 1.5 },
  ]) {
    expect(retrieveNeighbors(invalid)).toEqual({
      state: "blocked",
      reason: "invalid_input",
    });
  }
});
