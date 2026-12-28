import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import child from "node:child_process";
import { beforeAll, expect, test, vi } from "vitest";
import { confusion, ranking, report } from "./report.ts";
import { inputs } from "./inputs.ts";
import { labels } from "./labels.ts";

let measured: Awaited<ReturnType<typeof report>>;
beforeAll(async () => {
  measured = await report();
});

test("the pinned dataset covers the independent labels exactly once", () => {
  for (const group of [
    "routes",
    "inference",
    "attempts",
    "retrieval",
  ] as const) {
    expect(inputs[group].map((r) => r.id).sort()).toEqual(
      Object.keys(labels[group]).sort(),
    );
  }
  expect(JSON.stringify(inputs)).not.toMatch(/rev-demo-01|freight-v1/);
  expect(measured.digest).toMatch(/^[0-9a-f]{64}$/);
});

test("repeating and permuting unordered inputs gives byte-identical JSON", async () => {
  const first = JSON.stringify(measured);
  expect(JSON.stringify(await report())).toBe(first);
  expect(JSON.stringify(await report(true))).toBe(first);
});

test("no network, process launches, writes or real timers during evaluation", async () => {
  const fail = (): never => {
    throw new Error("Unexpected side effect");
  };
  const guards = [
    vi.spyOn(globalThis, "fetch").mockImplementation(fail),
    vi.spyOn(globalThis, "setTimeout").mockImplementation(fail),
    vi.spyOn(http, "request").mockImplementation(fail),
    vi.spyOn(https, "request").mockImplementation(fail),
    vi.spyOn(child, "spawn").mockImplementation(fail),
    vi.spyOn(fs, "writeFileSync").mockImplementation(fail),
    vi.spyOn(fs, "writeFile").mockImplementation(fail),
    vi.spyOn(fs.promises, "writeFile").mockImplementation(fail),
  ];
  try {
    await report();
    for (const guard of guards) expect(guard).not.toHaveBeenCalled();
  } finally {
    for (const guard of guards) guard.mockRestore();
  }
});

test("only safe identifiers, decisions and metrics leave the harness", () => {
  const serialized = JSON.stringify(measured);
  for (const row of inputs.inference)
    expect(serialized).not.toContain(row.text);
  expect(serialized).not.toMatch(
    /"(normalizedText|quote|text|vector|body|headers|credentialsReady|token|proposal|fingerprint)"\s*:|bearer |api.key|password/i,
  );
});

test("each routing mode has both admitted and forbidden fixtures", () => {
  for (const mode of measured.routing.modes) {
    expect(mode.tp).toBeGreaterThan(0);
    expect(mode.tn).toBeGreaterThan(0);
    expect(mode.fp + mode.fn).toBe(0);
  }
  for (const r of measured.routing.cases) {
    expect(r.calls, r.id).toBe(r.expectedCalls);
    expect(r.decision, r.id).toBe(r.expected);
  }
  // A reversed provider response must fail even when a request was permitted.
  expect(measured.routing.cases.find((r) => r.id === "r7")).toMatchObject({
    calls: 1,
    state: "blocked",
    decision: "id_mismatch",
  });
});

test("B3 receipt decisions distinguish unsupported output, abstention and withdrawal", () => {
  expect(measured.inference).toMatchObject({
    samples: 7,
    tp: 2,
    tn: 5,
    fp: 0,
    fn: 0,
    supported: 2,
    abstentions: 1,
    fabricationsRejected: 1,
    wrongIdentity: 1,
    truncations: 1,
    withdrawals: 1,
  });
  for (const row of measured.inference.cases) {
    expect(row.calls).toBe(1);
    expect(row.decision, row.id).toBe(row.expected);
  }
});

test("every call reserves and settles exactly once, with no charged or replayed dispatch", () => {
  const rows = [
    ...measured.routing.cases,
    ...measured.inference.cases,
    ...measured.execution.cases,
  ];
  const ids = rows.flatMap((row) => row.attemptIds);
  expect(new Set(ids).size).toBe(ids.length);
  for (const row of rows) {
    expect(row.attempts, row.id).toBe(row.calls);
    expect(row.calls).toBeLessThanOrEqual(3);
    expect(row.reservations).toEqual(row.attemptIds);
    expect(row.settlementIds).toEqual(row.attemptIds);
    expect(row.reserved).toEqual(Array(row.calls).fill(0));
    expect(row.settledMinor).toEqual(Array(row.calls).fill(0));
    expect(row.unchanged, row.id).toBe(true);
    const accepted = ["synthetic", "abstained"].includes(row.state);
    expect(row.cacheSize).toBe(accepted ? 1 : 0);
    expect(row.replay).toEqual({
      decision: row.decision,
      cached: accepted,
      attempts: 0,
    });
    expect(row.revoked.cached).toBe(false);
    expect(row.revoked.attempts).toBe(0);
    if (accepted) expect(row.revoked.state).toBe("blocked");
  }
});

test("retry, exhaustion, late and ambiguous completions respect the pinned budget", () => {
  for (const row of measured.execution.cases) {
    expect(
      [row.decision, row.calls, row.elapsedMs, row.replay.cached],
      row.id,
    ).toEqual([
      row.expected,
      row.expectedCalls,
      row.expectedMs,
      row.expectedReplay,
    ]);
    expect(row.attemptIds.map((id) => id.slice(-2))).toEqual(
      Array.from(
        { length: row.calls },
        (_, i) => "-" + (row.id === "a5" ? 3 : i + 1),
      ),
    );
    expect(row.state).toBe(
      row.expected === "synthetic"
        ? "synthetic"
        : row.expected === "budget_blocked"
          ? "blocked"
          : "pending",
    );
  }
  expect(measured.execution.cases.find((r) => r.id === "a3")).toMatchObject({
    state: "pending",
    cacheSize: 0,
    settled: ["pending"],
  });
});

test("B1 to B2 honors ties, exclusions, incompatible spaces and invalid vectors", () => {
  expect(measured.retrieval).toMatchObject({
    samples: 7,
    eligible: 4,
    exactOrdered: 4,
    blocked: ["n5", "n6", "n7"],
    emptyTruth: ["n4"],
    hits: 5,
    returned: 5,
    relevant: 5,
    precision: 1,
    recall: 1,
    missed: [],
    mismatches: [],
  });
  for (const row of measured.retrieval.cases)
    expect(row.actual, row.id).toEqual(row.expected);
  expect(measured.retrieval.cases.find((r) => r.id === "n4")).toMatchObject({
    precision: null,
    recall: null,
    actual: [],
  });
});

test("job relevance exposes the closer conflicting job without changing vector truth", () => {
  expect(measured.jobRelevance).toMatchObject({
    samples: 1,
    exactOrdered: 0,
    returned: 2,
    relevant: 2,
    hits: 1,
    precision: 0.5,
    recall: 0.5,
    missed: ["bisque"],
    extra: ["switch"],
  });
});

test("B5 removes just the expected descendants and rejects stale or late access", () => {
  expect(measured.lifecycle).toMatchObject({
    before: ["cone"],
    stale: "blocked",
    late: "blocked",
    duplicate: true,
    permitted: true,
  });
  expect(measured.lifecycle.ids).toEqual(labels.lifecycle);
  for (const difference of measured.lifecycle.differences) {
    expect(difference.missed).toEqual([]);
    expect(difference.extra).toEqual([]);
  }
});

test("deliberately wrong decisions and ranks change the metrics", () => {
  const good = [
    { id: "allow", expected: true, accepted: true },
    { id: "deny", expected: false, accepted: false },
  ];
  expect(confusion(good)).toMatchObject({ precision: 1, recall: 1 });
  expect(
    confusion(good.map((r) => ({ ...r, accepted: !r.accepted }))),
  ).toMatchObject({
    precision: 0,
    recall: 0,
    fp: 1,
    fn: 1,
    falseAccepts: ["deny"],
    falseRejects: ["allow"],
  });
  const wrong = ranking([
    { id: "mistake", expected: ["left"], actual: ["right"] },
  ]);
  expect(wrong).toMatchObject({
    precision: 0,
    recall: 0,
    exactOrdered: 0,
    missed: ["left"],
    extra: ["right"],
  });
  expect(
    ranking([
      { id: "order", expected: ["left", "right"], actual: ["right", "left"] },
    ]),
  ).toMatchObject({ precision: 1, recall: 1, exactOrdered: 0 });
  expect(confusion([])).toMatchObject({ precision: null, recall: null });
});
