import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { validateInference } from "../inference/index.ts";
import { checkRoute, validateEmbeddings } from "../validation/index.ts";

const id = z
  .string()
  .min(1)
  .max(256)
  .refine(
    (value) =>
      value.trim() === value && !/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value),
  );
const count = z.int().nonnegative();
const positive = z.int().positive();
const metering = z.object({
  usage: z.strictObject({ inputTokens: count, outputTokens: count }).nullable(),
});
const positions = z.array(count).max(65537);
const revision = z.strictObject({
  kind: z.literal("synthetic"),
  version: z.literal("synthetic-text-v1"),
  revisionId: id,
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  normalizedText: z
    .string()
    .min(1)
    .max(65536)
    .refine((text) => !/\p{Cs}/u.test(text)),
  boundaries: z.strictObject({ starts: positions, ends: positions }).optional(),
});
const identity = {
  policyRevision: id,
  configRevision: id,
};
const model = {
  agent: id,
  location: z.enum(["local", "hosted"]),
  provider: id,
  model: id,
  version: id,
};
const common = {
  ...identity,
  stageId: id,
  traceId: id,
  requestId: id,
  limits: z.strictObject({
    stageStartMs: count,
    deadlineMs: count,
    priorAttempts: count,
    remainingCalls: count,
    stageMs: positive.default(180_000),
    callMs: positive.default(60_000),
    maxTokens: positive.default(4096),
    maxBytes: positive.default(2 * 1024 * 1024),
  }),
};
const taskSchema = z.discriminatedUnion("schemaVersion", [
  z.strictObject({
    ...common,
    schemaVersion: z.literal("extraction-v1"),
    assignment: z.strictObject({ ...model, operation: z.literal("inference") }),
    revisions: z.tuple([revision]),
  }),
  z.strictObject({
    ...common,
    schemaVersion: z.literal("embedding-v1"),
    assignment: z.strictObject({
      ...model,
      operation: z.literal("embedding"),
      preprocessing: id,
      dimensions: positive,
    }),
    revisions: z.array(revision).min(1).max(128),
  }),
]);
type Task = z.infer<typeof taskSchema>;
const permissions = z.strictObject({
  ...identity,
  mode: z.unknown(),
  inputs: z.unknown(),
  assignments: z.unknown(),
  revisions: z.array(revision).min(1).max(128),
});
const eventSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("response"),
    body: z.string(),
    repairable: z.boolean().optional(),
  }),
  z.strictObject({
    kind: z.literal("transient"),
    safeToRetry: z.boolean(),
    retryAtMs: count.optional(),
    quotaResetMs: count.optional(),
  }),
  z.strictObject({
    kind: z.enum([
      "ambiguous",
      "credentials_missing",
      "permission_required",
      "unsafe_input",
    ]),
  }),
]);

type Validated =
  ReturnType<typeof validateInference> | ReturnType<typeof validateEmbeddings>;
type Success = Extract<Validated, { state: "synthetic" | "abstained" }>;
type Reason =
  | Exclude<Validated, Success>["reason"]
  | "policy_changed"
  | "configuration_changed"
  | "cancelled"
  | "reconcile"
  | "in_progress"
  | "transient"
  | "unsafe_input"
  | "token_limit"
  | "response_too_large"
  | "rights_unavailable"
  | "invalid_clock";
type Failure =
  | { state: "blocked"; reason: Reason }
  | { state: "pending"; reason: Reason; usage?: Usage };
type Outcome = Success | Failure;
const block = (reason: Reason): Failure => ({ state: "blocked", reason });
const pending = (reason: Reason): Failure => ({ state: "pending", reason });
type Usage =
  { inputUnits: number } | { inputTokens: number; outputTokens: number } | null;
type Attempt = {
  key: string;
  attemptId: string;
  traceId: string;
  startedAtMs: number;
  maximumMinor: 0;
  repair: boolean;
  // A retry can be ruled out after the transport attempt has already settled.
  finalFailure?: Failure;
  settlement?: {
    elapsedMs: number;
    usage: Usage;
    outcome: Failure | { state: "completed" };
  };
};
type Stage = { startMs: number; prior: number; attempts: Attempt[] };
type Call = {
  key: string;
  attemptId: string;
  request: Task;
  deadlineMs: number;
  maxTokens: number;
  maxBytes: number;
  repair: boolean;
  signal: AbortSignal;
};
export type ExecutionPorts = {
  now: () => number;
  jitter: (baseMs: number) => number;
  delay: (ms: number, signal: AbortSignal) => Promise<void>;
  transport: (call: Call) => Promise<unknown>;
  rights: () => unknown;
  journal: Map<string, Stage>;
  // Keep synthetic responses separate from the redacted attempt journal.
  cache: Map<string, string>;
  signal?: AbortSignal;
};

function authorize(
  task: Task,
  ports: ExecutionPorts,
  deadlineMs: number,
  remainingCalls: number,
) {
  const current = permissions.safeParse(ports.rights());
  if (!current.success) return block("invalid_input");
  const {
    mode,
    inputs,
    assignments,
    revisions,
    policyRevision,
    configRevision,
  } = current.data;
  const { agent, operation } = task.assignment;
  const context = {
    mode,
    inputs,
    assignments,
    agent,
    operation,
    deadlineMs,
    nowMs: ports.now(),
    remainingCalls,
  };
  const checked = checkRoute(context);
  if (checked.state === "blocked") return checked;
  if (policyRevision !== task.policyRevision) return block("policy_changed");
  if (configRevision !== task.configRevision)
    return block("configuration_changed");
  const { route, ids } = checked;
  if (
    Object.entries(task.assignment).some(
      ([field, value]) => Reflect.get(route, field) !== value,
    )
  )
    return block("route_mismatch");
  if (
    !isDeepStrictEqual(task.revisions, revisions) ||
    !isDeepStrictEqual(
      ids,
      revisions.map((r) => r.revisionId),
    )
  )
    return block("revision_mismatch");
  return { state: "ready", context, evidence: revisions[0] } as const;
}
type Admission = Extract<ReturnType<typeof authorize>, { state: "ready" }>;

function validate(task: Task, current: Admission, body: string): Outcome {
  if (Buffer.byteLength(body, "utf8") > task.limits.maxBytes)
    return block("response_too_large");
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return block("invalid_output");
  }
  if (task.schemaVersion === "embedding-v1")
    return validateEmbeddings(current.context, payload);
  const { assignment, schemaVersion, requestId, revisions } = task;
  const result = validateInference(
    { assignment, schemaVersion, requestId, evidence: revisions[0] },
    { context: current.context, evidence: current.evidence },
    payload,
  );
  // Refusal and truncation omit B3 metadata, but can still consume tokens.
  const units = metering.safeParse(payload);
  const usage = units.success ? units.data.usage : null;
  if (usage && usage.outputTokens > task.limits.maxTokens)
    return block("token_limit");
  if (result.state === "pending") return { ...result, usage };
  return result;
}
function usageOf(result: Outcome): Usage {
  if (result.state === "pending") return result.usage ?? null;
  if (result.state === "blocked") return null;
  return "metadata" in result ? result.metadata.usage : result.usage;
}

// The injected alarm also bounds a transport that ignores its abort signal.
// Only the caller of this race may settle the attempt or populate the cache.
async function dispatch(ports: ExecutionPorts, call: Omit<Call, "signal">) {
  const controller = new AbortController();
  const signal = controller.signal;
  const stop = () => controller.abort();
  ports.signal?.addEventListener("abort", stop, { once: true });
  try {
    const aborted = new Promise<null>((resolve) =>
      signal.addEventListener("abort", () => resolve(null), { once: true }),
    );
    const value = await Promise.race([
      aborted,
      ports.transport({ ...call, signal }),
      ports.delay(call.deadlineMs - ports.now(), signal).then(() => null),
    ]);
    const parsed = eventSchema.safeParse(value);
    if (ports.signal?.aborted) return { kind: "cancelled" } as const;
    if (ports.now() >= call.deadlineMs) return { kind: "timeout" } as const;
    return parsed.success ? parsed.data : ({ kind: "ambiguous" } as const);
  } catch {
    return { kind: "ambiguous" } as const;
  } finally {
    ports.signal?.removeEventListener("abort", stop);
    stop();
  }
}

function retryTime(
  ports: ExecutionPorts,
  ordinal: number,
  event: Extract<z.infer<typeof eventSchema>, { kind: "transient" }>,
) {
  const base = ordinal === 1 ? 5000 : 30000;
  const jitter = ports.jitter(base);
  if (!Number.isSafeInteger(jitter) || Math.abs(jitter) > base / 5) return null;
  return Math.max(
    ports.now() + base + jitter,
    event.retryAtMs ?? 0,
    event.quotaResetMs ?? 0,
  );
}

export async function execute(value: unknown, ports: ExecutionPorts) {
  const started = ports.now();
  let attempts = 0;
  let usage: Usage = null;
  let lastAttempt: Attempt | undefined;
  const finish = (outcome: Outcome, cached = false) => {
    if (
      lastAttempt &&
      (outcome.state === "blocked" || outcome.state === "pending")
    )
      lastAttempt.finalFailure = {
        state: outcome.state,
        reason: outcome.reason,
      };
    return {
      ...outcome,
      attempts,
      elapsedMs: ports.now() - started,
      cached,
      usage,
    };
  };
  const parsed = taskSchema.safeParse(value);
  if (!parsed.success) return finish(block("invalid_input"));
  const task = parsed.data;
  const { limits, stageId, traceId, ...request } = task;
  limits.maxTokens = Math.min(limits.maxTokens, 4096);
  limits.maxBytes = Math.min(limits.maxBytes, 2 * 1024 * 1024);
  // Parsed keys are in schema order. Trace IDs and changing balances are not work identity.
  const key = createHash("sha256")
    .update(JSON.stringify([stageId, request]))
    .digest("hex");
  const stage: Stage = ports.journal.get(stageId) ?? {
    startMs: limits.stageStartMs,
    prior: limits.priorAttempts,
    attempts: [],
  };
  if (started < limits.stageStartMs || stage.startMs !== limits.stageStartMs)
    return finish(block("invalid_clock"));
  const deadline = Math.min(
    limits.deadlineMs,
    stage.startMs + Math.min(limits.stageMs, 180_000),
  );
  const previous = stage.attempts.findLast((a) => a.key === key);
  const spent = () =>
    Math.max(
      stage.prior + stage.attempts.length,
      limits.priorAttempts + attempts,
    );
  const remaining = () =>
    Math.min(limits.remainingCalls - attempts, 3 - spent());
  let repair = false;

  while (true) {
    if (ports.signal?.aborted) return finish(pending("cancelled"));
    const replay = attempts === 0 && previous;
    if (replay) {
      if (replay.finalFailure) {
        usage = structuredClone(replay.settlement?.usage ?? null);
        return finish(replay.finalFailure);
      }
      if (replay.settlement?.outcome.state !== "completed")
        return finish(pending("in_progress"));
    }
    let admission;
    try {
      admission = authorize(
        task,
        ports,
        deadline,
        replay ? 1 : Math.max(0, remaining()),
      );
    } catch {
      return finish(block("rights_unavailable"));
    }
    if (admission.state !== "ready") return finish(admission);
    if (replay) {
      const body = ports.cache.get(key);
      if (body === undefined) return finish(pending("reconcile"));
      const result = validate(task, admission, body);
      usage = usageOf(result);
      return finish(result, true);
    }

    // Synchronous check and reservation in one JS turn. Include prior queue attempts.
    const ordinal = spent() + 1;
    const now = ports.now();
    const deadlineMs = Math.min(
      deadline,
      now + Math.min(60_000, limits.callMs),
    );
    if (now >= deadlineMs) return finish(pending("timeout"));
    const attempt: Attempt = {
      key,
      attemptId: key + "-" + ordinal,
      traceId,
      startedAtMs: now,
      maximumMinor: 0,
      repair,
    };
    lastAttempt = attempt;
    stage.prior = ordinal - 1 - stage.attempts.length;
    stage.attempts.push(attempt);
    ports.journal.set(stageId, stage);
    attempts++;
    const event = await dispatch(ports, {
      key,
      attemptId: attempt.attemptId,
      request: structuredClone(task),
      deadlineMs,
      maxTokens: limits.maxTokens,
      maxBytes: limits.maxBytes,
      repair,
    });

    let outcome: Outcome;
    let retry = false;
    repair = false;
    try {
      // The reservation belongs to this receipt even if the future balance is zero.
      const receipt = authorize(task, ports, deadlineMs, 1);
      if (ports.signal?.aborted || event.kind === "cancelled")
        outcome = pending("cancelled");
      else if (ports.now() >= deadlineMs || event.kind === "timeout")
        outcome = pending("timeout");
      else if (event.kind === "ambiguous") outcome = pending("reconcile");
      else if (receipt.state !== "ready") outcome = receipt;
      else if (event.kind === "transient") {
        retry = event.safeToRetry;
        outcome = pending(retry ? "transient" : "reconcile");
      } else if (event.kind === "response") {
        outcome = validate(task, receipt, event.body);
        if (
          outcome.state === "blocked" &&
          event.repairable &&
          !stage.attempts.some((a) => a.repair) &&
          ["invalid_output", "invalid_envelope", "invalid_proposal"].includes(
            outcome.reason,
          )
        ) {
          retry = true;
          repair = true;
        }
      } else outcome = block(event.kind);
    } catch {
      outcome = block("rights_unavailable");
    }
    usage = usageOf(outcome);
    attempt.settlement = {
      elapsedMs: ports.now() - now,
      usage: structuredClone(usage),
      outcome:
        outcome.state === "synthetic" || outcome.state === "abstained"
          ? { state: "completed" }
          : { state: outcome.state, reason: outcome.reason },
    };
    if (
      attempt.settlement.outcome.state === "completed" &&
      event.kind === "response"
    )
      ports.cache.set(key, event.body);
    if (!retry) return finish(outcome);
    if (remaining() <= 0) return finish(block("budget_blocked"));
    if (event.kind === "transient") {
      let at;
      try {
        at = retryTime(ports, ordinal, event);
        if (at === null) return finish(block("invalid_input"));
        if (at >= deadline) return finish(pending("timeout"));
        await ports.delay(
          at - ports.now(),
          ports.signal ?? new AbortController().signal,
        );
      } catch {
        return finish(pending(ports.signal?.aborted ? "cancelled" : "timeout"));
      }
      if (ports.signal?.aborted) return finish(pending("cancelled"));
      if (ports.now() < at) return finish(block("invalid_clock"));
    }
  }
}
