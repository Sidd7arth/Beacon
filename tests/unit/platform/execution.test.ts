import { afterEach, expect, test, vi } from "vitest";
import {
  execute,
  type ExecutionPorts,
} from "../../../src/providers/execution/index.ts";

const evidence = {
  kind: "synthetic",
  version: "synthetic-text-v1",
  revisionId: "rev-demo-01",
  fingerprint: "a".repeat(64),
  normalizedText: "We need exports.",
};
const model = { provider: "demo", model: "extractor", version: "v1" };
const assignment = {
  agent: "extraction",
  operation: "inference",
  location: "hosted",
  ...model,
};
const task = {
  stageId: "stage-1",
  traceId: "trace-1",
  policyRevision: "p1",
  configRevision: "c1",
  requestId: "req-1",
  schemaVersion: "extraction-v1",
  assignment,
  revisions: [evidence],
  limits: {
    stageStartMs: 0,
    deadlineMs: 300_000,
    priorAttempts: 0,
    remainingCalls: 3,
  },
};
const input = {
  id: evidence.revisionId,
  withdrawn: false,
  expiresAtMs: 400_000,
  inference: true,
  embedding: true,
  hostedProviders: ["demo"],
};
const route = {
  ...assignment,
  available: true,
  credentialsReady: true,
  loadedVersion: "v1",
  expiresAtMs: 400_000,
  maximumMinor: 0 as number | null,
};
const rights = {
  policyRevision: "p1",
  configRevision: "c1",
  mode: "hosted_only",
  inputs: [input],
  assignments: [route],
  revisions: [evidence],
};
const response = {
  ...model,
  requestId: task.requestId,
  schemaVersion: task.schemaVersion,
  finishStatus: "complete",
  usage: { inputTokens: 5, outputTokens: 2 },
  confidence: null,
  proposal: {
    revisionId: evidence.revisionId,
    fingerprint: evidence.fingerprint,
    signal: "request",
    perspective: "firsthand",
    fields: { actor: { start: 0, end: 2, quote: "We" } },
  },
};
function reply(value: unknown) {
  return { kind: "response", body: JSON.stringify(value) };
}
afterEach(() => {
  vi.useRealTimers();
});
function setup() {
  vi.useFakeTimers({ now: 0 });
  const current = structuredClone(rights);
  const transport = vi.fn<ExecutionPorts["transport"]>(async () =>
    reply(response),
  );
  const ports: ExecutionPorts = {
    now: () => Date.now(),
    jitter: () => 0,
    delay: (ms, signal) =>
      new Promise<void>((resolve, reject) => {
        const stop = () => {
          clearTimeout(timer);
          reject(new Error("cancelled"));
        };
        const timer = setTimeout(() => {
          signal.removeEventListener("abort", stop);
          resolve();
        }, ms);
        signal.addEventListener("abort", stop, { once: true });
      }),
    rights: () => current,
    transport,
    journal: new Map(),
    cache: new Map(),
  };
  const attempts = () => ports.journal.get(task.stageId)?.attempts ?? [];
  return { ports, current, transport, attempts };
}

test("a denied hosted transfer reserves nothing and makes zero fake calls", async () => {
  const { ports, current, transport } = setup();
  current.inputs[0].hostedProviders = [];
  expect(await execute(task, ports)).toMatchObject({
    state: "blocked",
    reason: "transfer_denied",
    attempts: 0,
  });
  expect(transport).not.toHaveBeenCalled();
  expect(ports.journal.size).toBe(0);
});

const transient = { kind: "transient", safeToRetry: true };
const limited = (
  overrides: Partial<typeof task.limits> & {
    maxTokens?: number;
    maxBytes?: number;
    stageMs?: number;
    callMs?: number;
  },
) => ({ ...task, limits: { ...task.limits, ...overrides } });

test.each([
  ["no credential", { credentialsReady: false }, "credentials_missing"],
  ["unknown cost", { maximumMinor: null }, "budget_blocked"],
  ["positive cost", { maximumMinor: 1 }, "budget_blocked"],
  ["wrong loaded version", { loadedVersion: "old" }, "model_changed"],
  ["unavailable", { available: false }, "unavailable"],
] as const)("%s denies before dispatch", async (_, change, reason) => {
  const { ports, transport, current } = setup();
  Object.assign(current.assignments[0], change);
  expect(await execute(task, ports)).toMatchObject({
    state: "blocked",
    reason,
    attempts: 0,
  });
  expect(transport).not.toHaveBeenCalled();
  expect(ports.journal.size).toBe(0);
});

test.each([
  [limited({ priorAttempts: 3 }), "budget_blocked"],
  [limited({ remainingCalls: 0 }), "budget_blocked"],
  [limited({ deadlineMs: 0 }), "timeout"],
  [
    { ...task, revisions: [{ ...evidence, fingerprint: "bad" }] },
    "invalid_input",
  ],
  [{ ...task, schemaVersion: "next" }, "invalid_input"],
  [{ ...task, allowFallback: true }, "invalid_input"],
  [{ ...task, configRevision: "c2" }, "configuration_changed"],
  [{ ...task, policyRevision: "p2" }, "policy_changed"],
  [
    { ...task, assignment: { ...assignment, model: "other" } },
    "route_mismatch",
  ],
] as const)(
  "rejects inadmissible input #%# before reservation",
  async (request, reason) => {
    const { ports, transport } = setup();
    expect(await execute(request, ports)).toMatchObject({
      state: "blocked",
      reason,
      attempts: 0,
    });
    expect(transport).not.toHaveBeenCalled();
    expect(ports.journal.size).toBe(0);
  },
);

test("the last admitted call settles once and replays only with fresh access", async () => {
  const { ports, transport, current, attempts } = setup();
  const last = limited({ priorAttempts: 2, remainingCalls: 1 });
  expect(await execute(last, ports)).toMatchObject({
    state: "synthetic",
    proposal: response.proposal,
    attempts: 1,
    cached: false,
    usage: response.usage,
  });
  const replay = {
    ...limited({ remainingCalls: 0, priorAttempts: 3 }),
    traceId: "new-trace",
  };
  expect(await execute(replay, ports)).toMatchObject({
    state: "synthetic",
    attempts: 0,
    cached: true,
  });
  current.inputs[0].withdrawn = true;
  expect(await execute(replay, ports)).toMatchObject({
    state: "blocked",
    reason: "withdrawn",
    attempts: 0,
  });
  expect(transport).toHaveBeenCalledTimes(1);
  expect(attempts()).toMatchObject([
    {
      attemptId: expect.stringMatching(/-3$/),
      maximumMinor: 0,
      settlement: { outcome: { state: "completed" }, usage: response.usage },
    },
  ]);
  expect(JSON.stringify(attempts())).not.toContain(evidence.normalizedText);
});

test("hybrid assignments run local embeddings and hosted inference independently", async () => {
  const { ports, transport, current, attempts } = setup();
  const space = {
    provider: "offline",
    model: "encoder",
    version: "v2",
    preprocessing: "text-v1",
    dimensions: 2,
  };
  const embedding = {
    ...space,
    agent: "grouping",
    operation: "embedding",
    location: "local",
  };
  current.mode = "hybrid";
  current.assignments.push({ ...route, ...embedding, loadedVersion: "v2" });
  const embed = {
    ...task,
    assignment: embedding,
    schemaVersion: "embedding-v1",
  };
  const items = [{ id: input.id, space, vector: [1, 2] }];
  transport.mockResolvedValueOnce(reply({ items, usage: null }));
  const result = await execute(embed, ports);
  expect(result).toMatchObject({ state: "synthetic", usage: null, items });
  expect(await execute(task, ports)).toMatchObject({
    state: "synthetic",
    usage: response.usage,
  });
  expect(
    transport.mock.calls.map(([call]) => call.request.assignment.location),
  ).toEqual(["local", "hosted"]);
  expect(new Set(attempts().map((a) => a.key)).size).toBe(2);
  expect(JSON.stringify(attempts())).not.toContain("vector");
  current.inputs[0].embedding = false;
  expect(await execute(embed, ports)).toMatchObject({
    reason: "permission_required",
    attempts: 0,
  });
  expect(transport).toHaveBeenCalledTimes(2);
});

test("local-only embedding rejects a reordered batch and never returns partial vectors", async () => {
  const { ports, current, transport } = setup();
  const space = { ...model, dimensions: 2, preprocessing: "text-v1" };
  const embedding = {
    ...assignment,
    ...space,
    operation: "embedding",
    location: "local",
  };
  Object.assign(current.assignments[0], embedding);
  current.mode = "local_only";
  current.inputs.push({ ...input, id: "rev-02" });
  current.revisions.push({
    ...evidence,
    revisionId: "rev-02",
    fingerprint: "b".repeat(64),
  });
  const request = {
    ...task,
    schemaVersion: "embedding-v1",
    assignment: embedding,
    revisions: current.revisions,
  };
  const items = current.inputs
    .map(({ id }) => ({ id, space, vector: [1, 2] }))
    .reverse();
  transport.mockResolvedValueOnce(reply({ items, usage: null }));
  const result = await execute(request, ports);
  expect(result).toMatchObject({ reason: "id_mismatch", attempts: 1 });
  expect(result).not.toHaveProperty("items");
  expect(ports.cache.size).toBe(0);
});

test("a shared stage counts prior attempts across distinct keys", async () => {
  const { ports, transport, attempts } = setup();
  expect(await execute(limited({ priorAttempts: 2 }), ports)).toMatchObject({
    state: "synthetic",
  });
  expect(await execute({ ...task, requestId: "other" }, ports)).toMatchObject({
    reason: "budget_blocked",
  });
  expect(attempts()).toHaveLength(1);
  expect(transport).toHaveBeenCalledTimes(1);
});

test("honors both retry hints, injected jitter, and exact settlement order", async () => {
  const { ports, transport, attempts } = setup();
  ports.jitter = vi.fn((base) => (base === 5000 ? -250 : 500));
  transport
    .mockResolvedValueOnce({
      ...transient,
      retryAtMs: 6000,
      quotaResetMs: 7000,
    })
    .mockResolvedValueOnce(transient);
  const result = execute(task, ports);
  await vi.advanceTimersByTimeAsync(6999);
  expect(transport).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(30501);
  expect(await result).toMatchObject({
    state: "synthetic",
    attempts: 3,
    elapsedMs: 37500,
  });
  expect(transport).toHaveBeenCalledTimes(3);
  expect(attempts().map((a) => a.startedAtMs)).toEqual([0, 7000, 37500]);
  expect(attempts().map((a) => a.settlement?.outcome)).toEqual([
    { state: "pending", reason: "transient" },
    { state: "pending", reason: "transient" },
    { state: "completed" },
  ]);
  expect(new Set(attempts().map((a) => a.attemptId)).size).toBe(3);
  expect(new Set(attempts().map((a) => a.key)).size).toBe(1);
  expect(vi.getTimerCount()).toBe(0);
});

test.each([
  [0, 3, 3, 35000],
  [2, 3, 1, 0],
  [0, 1, 1, 0],
  [1, 2, 2, 30000],
])(
  "counts previous %i and remaining %i before retry",
  async (priorAttempts, remainingCalls, calls, elapsedMs) => {
    const { ports, transport, attempts } = setup();
    transport.mockResolvedValue(transient);
    const result = execute(limited({ priorAttempts, remainingCalls }), ports);
    await vi.runAllTimersAsync();
    expect(await result).toMatchObject({
      reason: "budget_blocked",
      attempts: calls,
      elapsedMs,
    });
    expect(transport).toHaveBeenCalledTimes(calls);
    expect(attempts().filter((a) => a.settlement)).toHaveLength(calls);
  },
);

test("no backoff or second call when Retry-After reaches the stage ceiling", async () => {
  const { ports, transport } = setup();
  transport.mockResolvedValueOnce({ ...transient, retryAtMs: 180000 });
  expect(await execute(limited({ stageMs: 250000 }), ports)).toMatchObject({
    state: "pending",
    reason: "timeout",
    attempts: 1,
    elapsedMs: 0,
  });
  expect(vi.getTimerCount()).toBe(0);
  expect(transport).toHaveBeenCalledTimes(1);
});

test("rechecks transfer permission after backoff", async () => {
  const { ports, transport, current } = setup();
  transport.mockResolvedValueOnce(transient);
  const result = execute(task, ports);
  await vi.advanceTimersByTimeAsync(100);
  current.inputs[0].hostedProviders = [];
  await vi.advanceTimersByTimeAsync(4900);
  expect(await result).toMatchObject({
    reason: "transfer_denied",
    attempts: 1,
  });
  expect(transport).toHaveBeenCalledTimes(1);
});

test.each([
  [{ callMs: 120000 }, 60000],
  [{ deadlineMs: 600 }, 600],
  [{ stageMs: 400 }, 400],
  [{ callMs: 200, stageMs: 500 }, 200],
] as const)(
  "ignores late completion at the earliest deadline %#",
  async (limits, ms) => {
    const { ports, transport, attempts } = setup();
    const late = Promise.withResolvers<unknown>();
    transport.mockReturnValueOnce(late.promise);
    const request = limited(limits);
    const result = execute(request, ports);
    expect(transport.mock.calls[0][0].deadlineMs).toBe(ms);
    await vi.advanceTimersByTimeAsync(ms);
    expect(await result).toMatchObject({
      state: "pending",
      reason: "timeout",
      attempts: 1,
      elapsedMs: ms,
      usage: null,
    });
    expect(transport.mock.calls[0][0].signal.aborted).toBe(true);
    const before = structuredClone(attempts());
    late.resolve(reply(response));
    await vi.advanceTimersByTimeAsync(1);
    expect(attempts()).toEqual(before);
    expect(ports.cache.size).toBe(0);
    expect(await execute(request, ports)).toMatchObject({
      state: "pending",
      attempts: 0,
    });
    expect(transport).toHaveBeenCalledTimes(1);
  },
);

test("cancels a hanging call without waiting for the transport and ignores a concurrent duplicate", async () => {
  const { ports, transport, attempts } = setup();
  const controller = new AbortController();
  ports.signal = controller.signal;
  transport.mockReturnValueOnce(new Promise(() => {}));
  const result = execute(task, ports);
  expect(await execute(task, ports)).toMatchObject({
    state: "pending",
    reason: "in_progress",
    attempts: 0,
  });
  controller.abort();
  expect(await result).toMatchObject({
    state: "pending",
    reason: "cancelled",
    attempts: 1,
  });
  expect(attempts()).toMatchObject([
    { settlement: { outcome: { reason: "cancelled" } } },
  ]);
  expect(transport).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

test("cancelling a retry wait makes no further reservation", async () => {
  const { ports, transport, attempts } = setup();
  const controller = new AbortController();
  ports.signal = controller.signal;
  transport.mockResolvedValueOnce(transient);
  const result = execute(task, ports);
  await vi.advanceTimersByTimeAsync(1);
  controller.abort();
  expect(await result).toMatchObject({ reason: "cancelled", attempts: 1 });
  expect(attempts()).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(0);
});

test.each([
  [{ kind: "ambiguous" }, "reconcile"],
  [{ ...transient, safeToRetry: false }, "reconcile"],
  [{ ...transient, retryAtMs: -1 }, "reconcile"],
  [{ kind: "unsafe_input" }, "unsafe_input"],
  [{ kind: "credentials_missing" }, "credentials_missing"],
  [{ kind: "permission_required" }, "permission_required"],
  [{ kind: "response", body: "not JSON" }, "invalid_output"],
  [reply({ ...response, model: "other" }), "route_mismatch"],
  [
    reply({
      ...response,
      proposal: {
        ...response.proposal,
        fields: { job: { start: 0, end: 2, quote: "no" } },
      },
    }),
    "quote_mismatch",
  ],
  [reply({ ...response, finishStatus: "refused", proposal: null }), "refused"],
  [
    reply({ ...response, finishStatus: "truncated", proposal: null }),
    "truncated",
  ],
] as const)(
  "never blindly repeats a terminal or ambiguous disposition %#",
  async (event, reason) => {
    const { ports, transport, attempts } = setup();
    transport.mockResolvedValueOnce(event);
    expect(await execute(task, ports)).toMatchObject({ reason, attempts: 1 });
    expect(await execute(task, ports)).toMatchObject({ reason, attempts: 0 });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(attempts()).toMatchObject([{ settlement: { outcome: { reason } } }]);
    expect(ports.cache.size).toBe(0);
  },
);

test("transport errors stay private and leave unrelated work usable", async () => {
  const { ports, transport, attempts } = setup();
  const marker = "private fixture text";
  transport.mockRejectedValueOnce(new Error(marker));
  const result = await execute(task, ports);
  expect(result).toMatchObject({ state: "pending", reason: "reconcile" });
  expect(JSON.stringify([result, attempts()])).not.toContain(marker);
  expect(await execute({ ...task, stageId: "other" }, ports)).toMatchObject({
    state: "synthetic",
    attempts: 1,
  });
  expect(transport).toHaveBeenCalledTimes(2);
});

test.each([
  [
    "withdrawn",
    (c: typeof rights) => {
      c.inputs[0].withdrawn = true;
    },
  ],
  [
    "expired",
    (c: typeof rights) => {
      c.inputs[0].expiresAtMs = 0;
    },
  ],
  [
    "policy_changed",
    (c: typeof rights) => {
      c.policyRevision = "p2";
    },
  ],
  [
    "configuration_changed",
    (c: typeof rights) => {
      c.configRevision = "c2";
    },
  ],
  [
    "model_changed",
    (c: typeof rights) => {
      c.assignments[0].loadedVersion = "v2";
    },
  ],
  [
    "route_mismatch",
    (c: typeof rights) => {
      c.assignments[0].model = "substitute";
    },
  ],
  [
    "revision_mismatch",
    (c: typeof rights) => {
      c.revisions[0].fingerprint = "c".repeat(64);
    },
  ],
  [
    "revision_mismatch",
    (c: typeof rights) => {
      c.revisions[0].normalizedText = "replaced";
    },
  ],
  [
    "permission_required",
    (c: typeof rights) => {
      c.inputs[0].inference = false;
    },
  ],
  [
    "budget_blocked",
    (c: typeof rights) => {
      c.assignments[0].maximumMinor = null;
    },
  ],
] as const)(
  "rejects in-flight change %s and settles once",
  async (reason, change) => {
    const { ports, transport, current, attempts } = setup();
    transport.mockImplementationOnce(async () => {
      change(current);
      return reply(response);
    });
    expect(await execute(task, ports)).toMatchObject({
      state: "blocked",
      reason,
      attempts: 1,
    });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(attempts()).toMatchObject([{ settlement: { outcome: { reason } } }]);
    expect(ports.cache.size).toBe(0);
  },
);

test("admission and immutable task survive mutations of the caller and transport copies", async () => {
  const { ports, transport } = setup();
  const original = structuredClone(task);
  transport.mockImplementationOnce(async (call) => {
    original.revisions[0].normalizedText = "changed";
    call.request.revisions[0].normalizedText = "changed";
    return reply(response);
  });
  expect(await execute(original, ports)).toMatchObject({ state: "synthetic" });
  expect(await execute(task, ports)).toMatchObject({
    state: "synthetic",
    cached: true,
  });
  expect(transport).toHaveBeenCalledTimes(1);
});

test("repairs a schema error once within the attempt budget", async () => {
  const { ports, transport, attempts } = setup();
  const invalid = { ...reply({ ...response, proposal: {} }), repairable: true };
  transport.mockResolvedValue(invalid);
  expect(await execute(task, ports)).toMatchObject({
    state: "blocked",
    reason: "invalid_proposal",
    attempts: 2,
  });
  expect(transport.mock.calls.map(([call]) => call.repair)).toEqual([
    false,
    true,
  ]);
  expect(attempts().map((a) => a.repair)).toEqual([false, true]);
});

test("repair uses the final allowance and accepts an explicit abstention with unknown usage", async () => {
  const { ports, transport } = setup();
  transport
    .mockResolvedValueOnce({ ...reply({}), repairable: true })
    .mockResolvedValueOnce(
      reply({
        ...response,
        usage: null,
        finishStatus: "abstained",
        proposal: null,
      }),
    );
  expect(await execute(limited({ priorAttempts: 1 }), ports)).toMatchObject({
    state: "abstained",
    attempts: 2,
    usage: null,
  });
  expect(transport).toHaveBeenCalledTimes(2);
});

test("no repair of an identity error even when the transport asks", async () => {
  const { ports, transport } = setup();
  transport.mockResolvedValueOnce({
    ...reply({ ...response, requestId: "different" }),
    repairable: true,
  });
  expect(await execute(task, ports)).toMatchObject({
    reason: "request_mismatch",
    attempts: 1,
  });
  expect(transport).toHaveBeenCalledTimes(1);
});

test("enforces the 4096-token cap on dispatch, receipt and tighter replay", async () => {
  const { ports, transport } = setup();
  transport.mockResolvedValueOnce(
    reply({ ...response, usage: { inputTokens: 8, outputTokens: 4096 } }),
  );
  expect(await execute(limited({ maxTokens: 5000 }), ports)).toMatchObject({
    state: "synthetic",
  });
  expect(transport.mock.calls[0][0].maxTokens).toBe(4096);
  expect(await execute(limited({ maxTokens: 4095 }), ports)).toMatchObject({
    reason: "token_limit",
    attempts: 0,
  });
  transport.mockResolvedValueOnce(
    reply({ ...response, usage: { inputTokens: 8, outputTokens: 4097 } }),
  );
  expect(await execute({ ...task, stageId: "overflow" }, ports)).toMatchObject({
    reason: "token_limit",
    attempts: 1,
  });
});

test("counts decoded UTF-8 bytes before parsing and clamps to two MiB", async () => {
  const { ports, transport } = setup();
  const max = 2 * 1024 * 1024;
  transport.mockResolvedValueOnce({
    kind: "response",
    body: "é".repeat(max / 2) + " ",
  });
  expect(await execute(limited({ maxBytes: max * 2 }), ports)).toMatchObject({
    reason: "response_too_large",
    attempts: 1,
  });
  expect(transport.mock.calls[0][0].maxBytes).toBe(max);
  const body = JSON.stringify(response).padEnd(max);
  transport.mockResolvedValueOnce({ kind: "response", body });
  expect(await execute({ ...task, stageId: "exact" }, ports)).toMatchObject({
    state: "synthetic",
  });
});

test("an exhausted retry stays exhausted on replay with no duplicate settlement", async () => {
  const { ports, transport, attempts } = setup();
  transport.mockResolvedValueOnce(transient);
  const request = limited({ remainingCalls: 1 });
  expect(await execute(request, ports)).toMatchObject({
    reason: "budget_blocked",
  });
  expect(await execute(request, ports)).toMatchObject({
    reason: "budget_blocked",
    attempts: 0,
  });
  expect(attempts()).toHaveLength(1);
  expect(transport).toHaveBeenCalledTimes(1);
});

test("mutating a returned result cannot corrupt metering or cache", async () => {
  const { ports, attempts } = setup();
  const result = await execute(task, ports);
  if (result.usage && "outputTokens" in result.usage)
    result.usage.outputTokens = 100;
  expect(attempts()[0].settlement?.usage).toEqual(response.usage);
  expect(await execute(task, ports)).toMatchObject({
    usage: response.usage,
    cached: true,
    attempts: 0,
  });
});

test("expiry at the stage deadline denies before any dispatch", async () => {
  const { ports, transport } = setup();
  await vi.advanceTimersByTimeAsync(180000);
  expect(await execute(task, ports)).toMatchObject({
    reason: "timeout",
    attempts: 0,
  });
  expect(transport).not.toHaveBeenCalled();
});

test("a pre-cancelled task never reserves", async () => {
  const { ports, transport } = setup();
  ports.signal = AbortSignal.abort();
  expect(await execute(task, ports)).toMatchObject({
    reason: "cancelled",
    attempts: 0,
  });
  expect(transport).not.toHaveBeenCalled();
});

test("unavailable rights fail closed without exposing private exception details", async () => {
  const { ports, transport, attempts } = setup();
  ports.rights = vi
    .fn()
    .mockReturnValueOnce(rights)
    .mockImplementation(() => {
      throw new Error("sensitive");
    });
  const result = await execute(task, ports);
  expect(result).toMatchObject({ reason: "rights_unavailable", attempts: 1 });
  expect(JSON.stringify([result, attempts()])).not.toContain("sensitive");
  expect(transport).toHaveBeenCalledTimes(1);
});

test("truncation preserves known usage and still enforces the output cap", async () => {
  const { ports, transport, attempts } = setup();
  transport.mockResolvedValue(
    reply({ ...response, finishStatus: "truncated", proposal: null }),
  );
  expect(await execute(task, ports)).toMatchObject({
    state: "pending",
    reason: "truncated",
    usage: response.usage,
  });
  expect(attempts()[0].settlement?.usage).toEqual(response.usage);
  expect(
    await execute({ ...limited({ maxTokens: 1 }), stageId: "smaller" }, ports),
  ).toMatchObject({ reason: "token_limit" });
});

test("a synchronous transport exception is ambiguous and never reissued", async () => {
  const { ports, transport } = setup();
  transport.mockImplementationOnce(() => {
    throw new Error("sensitive");
  });
  expect(await execute(task, ports)).toMatchObject({
    state: "pending",
    reason: "reconcile",
    attempts: 1,
  });
  expect(await execute(task, ports)).toMatchObject({
    state: "pending",
    reason: "reconcile",
    attempts: 0,
  });
  expect(transport).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});
