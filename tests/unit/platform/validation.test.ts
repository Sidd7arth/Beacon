import { expect, test, vi } from "vitest";
import {
  checkRoute,
  validateEmbeddings,
} from "../../../src/providers/validation/index.ts";

const space = {
  provider: "demo",
  model: "encoder",
  version: "v1",
  preprocessing: "text-v1",
  dimensions: 2,
};
const assignment = {
  agent: "grouping",
  operation: "embedding",
  location: "hosted",
  ...space,
  available: true,
  credentialsReady: true,
  loadedVersion: "v1",
  expiresAtMs: 200,
  maximumMinor: 0,
};
const input = {
  id: "rev-demo-01",
  withdrawn: false,
  expiresAtMs: 180,
  inference: false,
  embedding: true,
  hostedProviders: ["demo"],
};
const request = {
  agent: "grouping",
  operation: "embedding",
  mode: "hybrid",
  nowMs: 100,
  deadlineMs: 150,
  remainingCalls: 1,
  inputs: [input],
  assignments: [assignment],
};
const item = { id: input.id, space, vector: [0.6, 0.8] };
const response = { items: [item], usage: null };

// The only transport lives in this test. No denied input reaches it.
function exercise(context: unknown) {
  const fake = vi.fn(() => response);
  const decision = checkRoute(context);
  const result =
    decision.state === "ready" ? validateEmbeddings(context, fake()) : decision;
  return { fake, result };
}

test("a single denied transfer prevents the entire hosted batch from reaching the fake", () => {
  const { fake, result } = exercise({
    ...request,
    inputs: [
      input,
      { ...input, id: "rev-demo-02", hostedProviders: ["other"] },
    ],
  });
  expect(result).toEqual({ state: "blocked", reason: "transfer_denied" });
  expect(fake).not.toHaveBeenCalled();
});

const local = { ...assignment, location: "local" };
const inference = {
  agent: "triage",
  operation: "inference",
  location: "local",
  provider: "demo",
  model: "classifier",
  version: "v2",
  loadedVersion: "v2",
  available: true,
  credentialsReady: true,
  expiresAtMs: 190,
  maximumMinor: 0,
};

test("rev-demo-01 stays synthetic after an explicitly permitted hosted dispatch", () => {
  const { fake, result } = exercise({ ...request, mode: "hosted_only" });
  expect(fake).toHaveBeenCalledTimes(1);
  expect(result).toEqual({ state: "synthetic", items: [item], usage: null });
});

test("local-only needs processing rights but no transfer", () => {
  const context = {
    ...request,
    mode: "local_only",
    assignments: [local],
    inputs: [{ ...input, hostedProviders: [] }],
  };
  expect(exercise(context).result.state).toBe("synthetic");
  expect(
    checkRoute({
      ...context,
      inputs: [{ ...input, embedding: false, inference: true }],
    }),
  ).toEqual({ state: "blocked", reason: "permission_required" });
});

test("hybrid resolves distinct assignments by agent and operation without fallback", () => {
  const assignments = [inference, { ...local, agent: "triage" }, assignment];
  const triage = {
    ...request,
    agent: "triage",
    operation: "inference",
    assignments,
    inputs: [{ ...input, inference: true }],
  };
  expect(checkRoute(triage)).toEqual({
    state: "ready",
    route: inference,
    ids: [input.id],
  });
  expect(checkRoute({ ...request, assignments })).toMatchObject({
    state: "ready",
    route: assignment,
  });
  expect(checkRoute({ ...triage, inputs: [input] })).toMatchObject({
    reason: "permission_required",
  });
  expect(validateEmbeddings(triage, response)).toEqual({
    state: "blocked",
    reason: "embedding_required",
  });
});

test.each([
  ["not_configured", { assignments: [] }],
  ["not_configured", { assignments: [{ ...inference, agent: request.agent }] }],
  ["not_configured", { agent: "other" }],
  ["ambiguous_assignment", { assignments: [assignment, local] }],
  ["mode_mismatch", { mode: "local_only" }],
  ["mode_mismatch", { mode: "hosted_only", assignments: [local] }],
  ["withdrawn", { inputs: [{ ...input, withdrawn: true }] }],
  ["expired", { inputs: [{ ...input, expiresAtMs: 100 }] }],
  ["permission_required", { inputs: [{ ...input, embedding: false }] }],
  ["expired", { assignments: [{ ...assignment, expiresAtMs: 100 }] }],
  [
    "unavailable",
    { assignments: [{ ...assignment, available: false }, inference] },
  ],
  [
    "credentials_missing",
    { assignments: [{ ...assignment, credentialsReady: false }] },
  ],
  ["model_changed", { assignments: [{ ...assignment, loadedVersion: "v2" }] }],
  ["budget_blocked", { assignments: [{ ...assignment, maximumMinor: null }] }],
  ["budget_blocked", { assignments: [{ ...assignment, maximumMinor: 1 }] }],
  ["budget_blocked", { remainingCalls: 0 }],
  ["timeout", { deadlineMs: 100 }],
  ["invalid_input", { nowMs: NaN }],
  ["invalid_input", { remainingCalls: -1 }],
  ["invalid_input", { inputs: [] }],
  ["invalid_input", { inputs: [input, input] }],
  ["invalid_input", { inputs: [{ ...input, embedding: "yes" }] }],
  ["invalid_input", { assignments: [{ ...assignment, version: " " }] }],
  ["invalid_input", { assignments: [{ ...assignment, dimensions: 1.5 }] }],
  ["invalid_input", { assignments: [{ ...assignment, provider: undefined }] }],
  ["invalid_input", { mode: "auto" }],
])("blocks %s before dispatch (case %#)", (reason, changes) => {
  const { fake, result } = exercise({ ...request, ...changes });
  expect(result).toEqual({ state: "blocked", reason });
  expect(fake).not.toHaveBeenCalled();
});

const second = { ...item, id: "rev-demo-02", vector: [1, 0] };
const pair = { ...request, inputs: [input, { ...input, id: second.id }] };
const usage = { inputUnits: 2 };
test("a complete ordered batch retains revision identities, space and usage", () => {
  const result = validateEmbeddings(pair, { items: [item, second], usage });
  expect(result).toEqual({ state: "synthetic", items: [item, second], usage });
});
test.each(
  [
    [],
    [item],
    [item, second, item],
    [second, item],
    [item, item],
    [item, { ...second, id: "rev-other" }],
  ].map((items) => ({ items })),
)("rejects any mismatch in ordered revision IDs (case %#)", ({ items }) => {
  expect(validateEmbeddings(pair, { items, usage })).toEqual({
    state: "blocked",
    reason: "id_mismatch",
  });
});
test.each([
  ["space_mismatch", { space: { ...space, provider: "other" } }],
  ["space_mismatch", { space: { ...space, model: "other" } }],
  ["space_mismatch", { space: { ...space, version: "v2" } }],
  ["space_mismatch", { space: { ...space, preprocessing: "text-v2" } }],
  [
    "dimension_mismatch",
    { space: { ...space, dimensions: 3 }, vector: [1, 0, 0] },
  ],
  ["dimension_mismatch", { vector: [1] }],
  ["dimension_mismatch", { vector: [1, 0, 0] }],
  ["zero_vector", { vector: [0, -0] }],
  ["invalid_output", { vector: [1, NaN] }],
  ["invalid_output", { vector: [Infinity, 1] }],
  ["invalid_output", { vector: [1, -Infinity] }],
  ["invalid_output", { vector: ["1", 0] }],
  ["invalid_output", { space: null }],
  ["invalid_output", { verified: true }],
  ["invalid_output", { id: undefined }],
])(
  "rejects the entire mixed or malformed batch for %s (case %#)",
  (reason, changes) => {
    const result = validateEmbeddings(pair, {
      items: [item, { ...second, ...changes }],
      usage,
    });
    expect(result).toEqual({ state: "blocked", reason });
  },
);
test("receipt rejects malformed envelopes and untrusted verification flags", () => {
  for (const raw of [
    null,
    {},
    { items: [item] },
    { ...response, verified: true },
    { ...response, usage: { inputUnits: -1 } },
  ]) {
    expect(validateEmbeddings(request, raw)).toEqual({
      state: "blocked",
      reason: "invalid_output",
    });
  }
});
test("receipt rechecks withdrawal, expiry, deadline and model change", () => {
  for (const [changes, reason] of [
    [{ inputs: [{ ...input, withdrawn: true }] }, "withdrawn"],
    [{ inputs: [{ ...input, expiresAtMs: 99 }] }, "expired"],
    [{ nowMs: 150 }, "timeout"],
    [
      { assignments: [{ ...assignment, loadedVersion: "v2", version: "v2" }] },
      "space_mismatch",
    ],
  ] as const) {
    expect(validateEmbeddings({ ...request, ...changes }, response)).toEqual({
      state: "blocked",
      reason,
    });
  }
});
