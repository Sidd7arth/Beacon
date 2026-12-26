import type pg from "pg";
import type { PgBoss } from "pg-boss";
import { transaction } from "../db.ts";
import { sourceIds, checkAccess } from "./contract.ts";
import {
  deadlineMs,
  discoveryQueue,
  hour,
  lockScope,
  maxPages,
  type Connectors,
} from "./store.ts";

export type SendDiscovery = (
  client: pg.PoolClient,
  id: string,
  dueAt?: Date,
) => Promise<void>;
export function sendDiscovery(boss: PgBoss): SendDiscovery {
  return async (client, id, dueAt) => {
    const job = await boss.send(
      discoveryQueue,
      { id },
      {
        retryLimit: 2,
        retryDelay: 5,
        expireInSeconds: 920,
        startAfter: dueAt,
        db: { executeSql: (sql, values) => client.query(sql, values) },
      },
    );
    if (!job) throw Error("Discovery queue refused job");
  };
}
function slotAt(now: Date) {
  // Asia/Kolkata minute 00. Local hour boundaries are UTC minute 30 under current IANA rules.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(now);
  const minute = Number(parts.find((p) => p.type === "minute")?.value);
  const second = Number(parts.find((p) => p.type === "second")?.value);
  return new Date(
    now.getTime() - minute * 60000 - second * 1000 - now.getUTCMilliseconds(),
  );
}
export async function schedule(
  pool: pg.Pool,
  connectors: Connectors,
  send: SendDiscovery,
  now: Date,
) {
  await transaction(pool, async (client) => {
    const slot = slotAt(now);
    // Serialize competing slot dispatchers without holding a lock during network work.
    await client.query("select pg_advisory_xact_lock(745311)");
    const last = await client.query<{ slot: Date }>(
      "select slot from beacon.discovery_slot order by slot desc limit 1",
    );
    if (last.rows[0]?.slot >= slot) return;
    const missed = last.rows[0]
      ? Math.max(0, (+slot - +last.rows[0].slot) / hour - 1)
      : 0;
    await client.query("insert into beacon.discovery_slot values($1,$2)", [
      slot,
      missed,
    ]);
    for (const id of sourceIds) {
      const s = await lockScope(client, id);
      const access = checkAccess(id, s, now, !!connectors[id]);
      const attention =
        s.window_policy === s.revision &&
        (s.last_reason === "cursor_attention" ||
          s.last_reason === "permission_required")
          ? s.last_reason
          : null;
      const slotEnd = +slot + hour;
      const dueAt = new Date(
        Math.max(+now, Number(s.next_due), Number(s.hold_until)),
      );
      const reason =
        (access.state === "rate_limited" && Number(s.hold_until) < slotEnd
          ? null
          : access.state) ??
        attention ??
        (s.next_due && +s.next_due >= slotEnd ? "cadence" : null);
      const active = await client.query(
        "select 1 from beacon.source_run where source_id=$1 and state in ('pending','running')",
        [id],
      );
      const skip = reason ?? (active.rowCount ? "in_progress" : null);
      const run = await client.query<{ id: string }>(
        `insert into beacon.source_run(source_id,slot,state,reason,due_at,deadline,policy_revision)
      values($1,$2,$3,$4,$5,$6,$7) returning id`,
        [
          id,
          slot,
          skip ? "skipped" : "pending",
          skip,
          skip ? now : dueAt,
          skip ? now : new Date(+dueAt + deadlineMs),
          s.revision,
        ],
      );
      if (!skip) await send(client, run.rows[0].id, dueAt);
    }
  });
}
export async function recover(pool: pg.Pool, send: SendDiscovery, now: Date) {
  await transaction(pool, async (client) => {
    const runs = await client.query<{
      id: string;
      source_id: string;
      epoch: number;
      deadline: Date;
      requested: number;
    }>(
      `select * from beacon.source_run
   where (state='running' and lease_until<=$1) or (state in ('running','pending') and deadline<=$1)
   order by deadline limit 20 for update skip locked`,
      [now],
    );
    for (const run of runs.rows) {
      const retry =
        run.deadline > now && run.epoch < 3 && run.requested < maxPages;
      await client.query(
        "update beacon.source_run set state=$2,reason=$3,lease_until=null where id=$1",
        [
          run.id,
          retry ? "pending" : "error",
          retry ? "lease_recovered" : "deadline_or_retry_limit",
        ],
      );
      if (retry) await send(client, run.id);
      else
        await client.query(
          "update beacon.source set last_state='error',last_reason='deadline_or_retry_limit' where id=$1",
          [run.source_id],
        );
    }
  });
}
