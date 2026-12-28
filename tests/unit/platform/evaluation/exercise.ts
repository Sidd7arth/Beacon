import { createHash } from "node:crypto";
import {
  execute,
  type ExecutionPorts,
} from "../../../../src/providers/execution/index.ts";
import { validateEmbeddings } from "../../../../src/providers/validation/index.ts";
import { retrieveNeighbors } from "../../../../src/storage/retrieval/index.ts";
import { createInvalidation } from "../../../../src/storage/invalidation/index.ts";
import { inputs, metadata, type Point } from "./inputs.ts";

const model = {
  provider: "ceramic",
  model: "glaze",
  version: metadata.modelVersion,
};
const space = { ...model, preprocessing: "kiln-token-v1", dimensions: 2 };
const versions = {
  policyRevision: metadata.policyRevision,
  configRevision: metadata.routeRevision,
};
const expiresAtMs = 250_000;
const grant = (id: string) => ({
  id,
  inference: true,
  embedding: true,
  withdrawn: false,
  expiresAtMs,
  hostedProviders: [model.provider],
});
const available = {
  available: true,
  credentialsReady: true,
  maximumMinor: 0,
  expiresAtMs,
};
function evidence(revisionId: string, normalizedText: string) {
  return {
    kind: "synthetic",
    version: "synthetic-text-v1",
    revisionId,
    normalizedText,
    fingerprint: createHash("sha256").update(normalizedText).digest("hex"),
  };
}
type Route = (typeof inputs.routes)[number];
type Example = (typeof inputs.inference)[number];
type Script = (typeof inputs.attempts)[number];
type Case = Route | Example | Script;
type Attempt = Parameters<
  ExecutionPorts["journal"]["set"]
>[1]["attempts"][number];
type Action = Script["script"][number];

function proposal(row: Example, revision: ReturnType<typeof evidence>) {
  const { revisionId, fingerprint } = revision;
  return {
    ...model,
    requestId: "wrongId" in row ? "mismatch" : row.id,
    schemaVersion: metadata.inferenceSchema,
    finishStatus: row.finish,
    confidence: null,
    usage: null,
    proposal:
      "quote" in row
        ? {
            revisionId,
            fingerprint,
            signal: "request",
            perspective: "firsthand",
            fields: {
              job: {
                start: row.start,
                end: row.start + row.quote.length,
                quote: row.quote,
              },
            },
          }
        : null,
  };
}

// Only the alarm for a scripted hanging call wins its race. Backoff advances
// virtual time directly. This also works in a standalone Node process.
export async function dispatch(row: Case) {
  const inference = "text" in row;
  const fault = "fault" in row ? row.fault : "none";
  const location = "location" in row ? row.location : "local";
  const revisions = inference
    ? [evidence(row.id, row.text)]
    : [evidence(row.id + "-l", "Clay"), evidence(row.id + "-r", "Slip")];
  const assignment = {
    agent: "studio",
    location,
    ...(inference
      ? { operation: "inference", ...model }
      : { operation: "embedding", ...space }),
  };
  const rights = {
    ...versions,
    mode: "mode" in row ? row.mode : "local_only",
    revisions,
    inputs: revisions.map((r) => grant(r.revisionId)),
    assignments: [
      {
        ...assignment,
        ...available,
        available: fault !== "offline",
        loadedVersion: model.version,
      },
    ],
  };
  if (fault === "second-transfer") rights.inputs[1].hostedProviders = [];
  if (fault === "second-right") rights.inputs[1].embedding = false;
  const prior = "prior" in row ? row.prior : 0;
  const task = {
    ...versions,
    stageId: row.id,
    traceId: "trace-" + row.id,
    requestId: row.id,
    assignment,
    schemaVersion: inference
      ? metadata.inferenceSchema
      : metadata.embeddingSchema,
    revisions,
    limits: {
      stageStartMs: 0,
      deadlineMs: 180000,
      priorAttempts: prior,
      remainingCalls: 3 - prior,
    },
  };
  const items = revisions.map(({ revisionId }, index) => ({
    id: revisionId,
    space,
    vector: [2, index],
  }));
  if (fault === "reverse-response") items.reverse();
  const body = JSON.stringify(
    inference ? proposal(row, revisions[0]) : { items, usage: null },
  );
  const script: readonly Action[] = "script" in row ? row.script : ["success"];
  const calls: string[] = [];
  const settlements: string[] = [];
  let clock = 0;
  let hanging = false;
  const late = Promise.withResolvers<unknown>();
  const ports: ExecutionPorts = {
    now: () => clock,
    rights: () => rights,
    jitter: () => 0,
    cache: new Map(),
    journal: new Map(),
    delay: async (ms, signal) => {
      if (ms === 60000 && !hanging) {
        await new Promise<void>((done) =>
          signal.addEventListener("abort", () => done(), { once: true }),
        );
      } else clock += ms;
    },
    transport: async (call) => {
      const action = script[calls.length];
      calls.push(call.attemptId);
      if (!action) return { kind: "ambiguous" };
      const attempt = ports.journal.get(row.id)?.attempts.at(-1);
      if (!attempt || attempt.attemptId !== call.attemptId)
        throw new Error("Unreserved dispatch");
      // Observe every settlement write, including an overwrite of the same ID.
      let recorded: Attempt["settlement"];
      Object.defineProperty(attempt, "settlement", {
        enumerable: true,
        get: () => recorded,
        set: (value: Attempt["settlement"]) => {
          settlements.push(call.attemptId);
          recorded = value;
        },
      });
      if (action === "late") {
        hanging = true;
        return late.promise;
      }
      if (action === "transient")
        return { kind: "transient", safeToRetry: true };
      if (action === "ambiguous") return { kind: "ambiguous" };
      if ("withdraw" in row) rights.inputs[0].withdrawn = true;
      return { kind: "response", body };
    },
  };
  const outcome = await execute(task, ports);
  const journal = ports.journal.get(row.id)?.attempts ?? [];
  const snapshot = () =>
    JSON.stringify([journal, [...ports.cache], calls, settlements]);
  const first = snapshot();
  late.resolve({ kind: "response", body });
  await Promise.resolve();
  await Promise.resolve();
  const replay = await execute(task, ports);
  rights.inputs[0].withdrawn = true;
  const revoked = await execute(task, ports);
  const status = (value: typeof outcome) =>
    "reason" in value ? value.reason : value.state;
  return {
    id: row.id,
    state: outcome.state,
    decision: status(outcome),
    elapsedMs: outcome.elapsedMs,
    attempts: outcome.attempts,
    calls: calls.length,
    attemptIds: calls,
    reserved: journal.map((a) => a.maximumMinor),
    settled: journal.map((a) => a.settlement?.outcome.state ?? null),
    settlementIds: settlements,
    // B4 only admits zero-cost attempts. Never infer a paid amount from unknown usage.
    settledMinor: journal.map((a) =>
      a.settlement && a.maximumMinor === 0 ? 0 : null,
    ),
    reservations: journal.map((a) => a.attemptId),
    cacheSize: ports.cache.size,
    unchanged: first === snapshot(),
    replay: {
      decision: status(replay),
      cached: replay.cached,
      attempts: replay.attempts,
    },
    revoked: {
      state: revoked.state,
      cached: revoked.cached,
      attempts: revoked.attempts,
    },
  };
}

// Validate each provider space independently. Never reorder a response to
// rescue an incorrect order. Only the B2 candidate set is order independent.
function embeddings(points: Point[]) {
  const groups = Map.groupBy(points, (p) => p.space ?? space.version);
  const items = [];
  for (const [version, group] of groups) {
    const target = { ...space, version };
    const agent = "pottery",
      operation = "embedding";
    const result = validateEmbeddings(
      {
        agent,
        operation,
        mode: "local_only",
        nowMs: 0,
        deadlineMs: 2000,
        remainingCalls: 1,
        inputs: group.map((p) => grant(p.id)),
        assignments: [
          {
            agent,
            operation,
            location: "local",
            ...target,
            ...available,
            loadedVersion: version,
          },
        ],
      },
      {
        items: group.map((p) => ({
          id: p.id,
          space: target,
          vector: p.vector,
        })),
        usage: null,
      },
    );
    if (result.state === "blocked") return result;
    items.push(...result.items);
  }
  return { state: "synthetic", items, usage: null } as const;
}
export function search(points: Point[]) {
  const batch = embeddings(points);
  if (batch.state === "blocked") return batch.reason;
  const permissions = points.map((p) => ({
    id: p.id,
    allowRetrieval: !p.denied,
    withdrawn: false,
    expiresAtMs,
  }));
  const result = retrieveNeighbors({
    batch,
    queryId: "kiln",
    limit: metadata.limit,
    permissions,
    nowMs: 10,
  });
  return result.state === "blocked"
    ? result.reason
    : result.neighbors.map((n) => n.id);
}

export function removal(reverse: boolean) {
  const { points, artifacts, event } = structuredClone(inputs.lifecycle);
  if (reverse) {
    points.reverse();
    artifacts.reverse().forEach((node) => node.parents.reverse());
  }
  const batch = embeddings(points);
  if (batch.state !== "synthetic")
    throw new Error("Invalid lifecycle embeddings");
  const revisions = batch.items.map(({ id, space }) => ({
    id,
    space,
    withdrawn: false,
    allowRetrieval: true,
    expiresAtMs,
    generation: 1,
    fingerprint: evidence(id, id).fingerprint,
    policyRevision: metadata.policyRevision,
    processorRevision: metadata.routeRevision,
    schemaRevision: metadata.embeddingSchema,
  }));
  const index = createInvalidation(
    {
      kind: "synthetic",
      artifacts,
      revisions: revisions.map((row, i) => ({
        ...row,
        vector: batch.items[i].vector,
      })),
    },
    () => ({ nowMs: 10, revisions }),
  );
  if (index.state !== "ready") throw new Error(index.reason);
  const neighborIds = (id: string) => {
    const value = index.neighbors(id);
    return value.state === "synthetic" ? value.neighborIds : [];
  };
  const before = neighborIds("lookup");
  const target = revisions.find((r) => r.id === event.revisionId)!;
  target.generation = event.generation;
  target.withdrawn = true;
  const stale = index.read("lookup");
  const result = index.apply(event);
  if (result.state !== "applied") throw new Error("Removal did not apply");
  const delayed = index.complete("work-k", before);
  const duplicate = index.apply(event);
  const retained = [...revisions, ...artifacts]
    .map((row) => row.id)
    .filter((id) => index.read(id).state === "synthetic")
    .sort();
  return {
    before,
    stale: stale.state,
    late: delayed.state,
    duplicate:
      duplicate.state === "duplicate" &&
      [
        duplicate.invalidated,
        duplicate.cancelled,
        duplicate.pending,
        duplicate.blocked,
      ].every((ids) => !ids.length),
    permitted: result.pending.every(
      (p) =>
        !p.inputIds.includes(event.revisionId) &&
        index.checkIntent(p.id, p.key).state === "pending",
    ),
    ids: {
      invalidated: result.invalidated,
      retained,
      requeued: result.pending.map((p) => p.id),
      cancelled: result.cancelled,
      blocked: result.blocked.map((p) => p.id),
      after: neighborIds("lookup"),
      independent: neighborIds("parallel"),
    },
  };
}
