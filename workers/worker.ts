import { PgBoss } from "pg-boss";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { poolFor } from "../src/db.ts";
import { connection } from "../src/config.ts";
import { log, failure } from "../src/log.ts";
import { claim, commitEffect, dispatch } from "../src/jobs.ts";
import { health, queueName } from "../src/schema.ts";
import { sourceIds } from "../src/sources/contract.ts";
import { discoveryQueue, liveConnectors, sweep } from "../src/sources/store.ts";
import { recover, schedule, sendDiscovery } from "../src/sources/schedule.ts";
import { ingest } from "../src/sources/ingest.ts";

function safeJobError(error: unknown) {
  return new Error("Smoke processing failed", {
    cause: failure("smoke.failed", error),
  });
}
function safeDiscoveryError(error: unknown) {
  return new Error("Discovery failed", {
    cause: failure("discovery.job.failed", error),
  });
}

export async function startWorker(
  url: string,
  afterEffect?: () => Promise<void>,
) {
  const pool = poolFor(url);
  const id = randomUUID();
  const boss = new PgBoss({
    ...connection(url),
    migrate: false,
    createSchema: false,
    schedule: false,
    superviseIntervalSeconds: 5,
  });
  boss.on("error", (err) => failure("queue.error", err));
  const abort = new AbortController();
  const send = sendDiscovery(boss);
  let nextReconcile = 0;
  let ticking: Promise<void> | undefined;
  async function tick() {
    await dispatch(pool, boss);
    const now = new Date();
    await recover(pool, send, now);
    if (+now >= nextReconcile) {
      for (const source of sourceIds) await sweep(pool, source, now);
      await schedule(pool, liveConnectors, send, now);
      nextReconcile = +now + 60000;
    }
    await pool.query(
      "insert into beacon.worker(id) values($1) on conflict(id) do update set beat=now()",
      [id],
    );
  }
  try {
    const state = await health(pool);
    if (!state.database || !state.schema || !state.queue)
      throw Error("Not migrated");
    await boss.start();
    await boss.work(
      discoveryQueue,
      { localConcurrency: 2, pollingIntervalSeconds: 1 },
      async ([job]) => {
        try {
          const { id } = z.strictObject({ id: z.uuid() }).parse(job.data);
          await ingest(pool, id, liveConnectors, abort.signal);
        } catch (error) {
          throw safeDiscoveryError(error);
        }
      },
    );
    await boss.work(queueName, { pollingIntervalSeconds: 1 }, async ([job]) => {
      try {
        const payload = z.strictObject({ id: z.uuid() }).parse(job.data);
        const epoch = await claim(pool, payload.id, id);
        if (!epoch) {
          log("smoke.duplicate", { run: payload.id });
          return;
        }
        if (await commitEffect(pool, payload.id, id, epoch)) {
          log("smoke.complete", { run: payload.id, attempt: epoch });
          await afterEffect?.();
        }
      } catch (err) {
        // pg-boss persists the error. Keep raw driver/provider messages out of the queue.
        throw safeJobError(err);
      }
    });
    await tick();
  } catch (error) {
    await boss.stop();
    await pool.end();
    throw error;
  }
  log("worker.ready", { run: id });
  const timer = setInterval(() => {
    if (!ticking)
      ticking = tick()
        .catch((e) => {
          failure("worker.tick.failed", e);
        })
        .finally(() => {
          ticking = undefined;
        });
  }, 1000);
  return async () => {
    clearInterval(timer);
    abort.abort();
    await ticking;
    try {
      await boss.stop({ graceful: true, timeout: 10000 });
      await pool.query("delete from beacon.worker where id=$1", [id]);
    } finally {
      await pool.end();
    }
    log("worker.stopped", { run: id });
  };
}
