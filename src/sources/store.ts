import type pg from "pg";
import { checkAccess, type Access, type SourceId } from "./contract.ts";
import { transaction } from "../db.ts";
import { stackExchange } from "./stack-exchange.ts";

export const discoveryQueue = "beacon_source_ingest";
export const liveConnectors = { stack_exchange: stackExchange() };
export const hour = 3600000;
export const maxPages = 20;
export const leaseMs = 90000;
export const deadlineMs = 15 * 60000;
export type Connectors = Partial<
  Record<SourceId, import("./contract.ts").Connector>
>;
export type Source = Access & {
  id: SourceId;
  cadence_seconds: number;
  next_due: Date | null;
  last_state: string | null;
  last_reason: string | null;
  quota_remaining: number | null;
  last_success: Date | null;
  verified: boolean;
  completed_through: string | null;
  window_start: string | null;
  window_end: string | null;
  cursor: number | null;
  checkpoint_revision: number;
  retention_seconds: number | null;
  daily_requests: number | null;
  window_policy: number | null;
  gaps: number;
  cursor_reset: boolean;
};
const scopeQuery = `select s.*, p.revision,p.scope,p.reviewed_at,p.expires_at,p.revoked_at,
 p.collection,p.storage,p.zero_cost,p.daily_requests,p.retention_seconds from beacon.source s
 left join lateral (select * from beacon.source_policy p where p.source_id=s.id order by revision desc limit 1) p on true`;
export async function lockScope(client: pg.PoolClient, id: SourceId) {
  // Policy writes take this same lock. Read the revision in a fresh statement
  // after waiting so we never use the pre-lock snapshot of a revoked grant.
  await client.query("select id from beacon.source where id=$1 for update", [
    id,
  ]);
  const { rows } = await client.query<Source>(scopeQuery + " where s.id=$1", [
    id,
  ]);
  if (!rows[0]) throw Error("Missing source");
  return rows[0];
}
export async function status(pool: pg.Pool, now = new Date()) {
  const { rows } =
    await pool.query<Source>(`select s.*,p.revision,p.scope,p.reviewed_at,p.expires_at,p.revoked_at,
 p.collection,p.storage,p.zero_cost from beacon.source s left join beacon.source_health_policy p on p.source_id=s.id order by s.id`);
  const recent =
    await pool.query(`select source_id,slot,due_at,state,reason,requested,pages,seen,revisions,removed,epoch,policy_revision,transport from
 (select *,row_number() over(partition by source_id order by slot desc) as rank from beacon.source_run) runs
 where rank<=5 order by slot desc,source_id`);
  return rows.map((s) => {
    const access = checkAccess(s.id, s, now, s.id in liveConnectors);
    const current = s.revision !== null && s.window_policy === s.revision;
    const runs = recent.rows.filter((r) => r.source_id === s.id);
    const cursorTime = current ? (s.window_end ?? s.completed_through) : null;
    const allowedAt = Math.max(Number(s.next_due), Number(s.hold_until));
    const lastError =
      runs.find(
        (r) => r.policy_revision === s.revision && r.state !== "skipped",
      )?.state === "error";
    const lastState =
      s.last_state === "rate_limited" && Number(s.hold_until) <= +now
        ? s.cursor !== null
          ? "degraded"
          : s.verified
            ? "connected"
            : "not_verified"
        : s.last_state;
    const state =
      access.state ??
      (lastError ? "error" : current ? lastState : null) ??
      "not_verified";
    return {
      ...access,
      state,
      verified: state === "connected" && current && s.verified,
      lastSuccess: current ? s.last_success : null,
      cadenceSeconds: s.cadence_seconds,
      nextDue: allowedAt ? new Date(allowedAt) : null,
      holdUntil: s.hold_until,
      quotaRemaining: current ? s.quota_remaining : null,
      completedThrough: current ? s.completed_through : null,
      cursorPage: current ? s.cursor : null,
      cursorAgeSeconds:
        cursorTime === null
          ? null
          : Math.max(0, Math.floor(+now / 1000) - Number(cursorTime)),
      checkpointRevision: s.checkpoint_revision,
      permanentGaps: s.gaps,
      runs,
    };
  });
}
export async function purge(
  client: pg.PoolClient,
  id: SourceId,
  now: Date,
  revision: number | null,
) {
  const items = await client.query<{ id: string }>(
    `delete from beacon.source_item i where source_id=$1
 and (policy_revision is distinct from $2 or not exists (
 select 1 from beacon.source_evidence e where e.item_id=i.id and e.expires_at>$3)) returning id`,
    [id, revision, now],
  );
  await client.query(
    `delete from beacon.source_evidence e using beacon.source_item i where e.item_id=i.id
 and i.source_id=$1 and e.expires_at<=$2`,
    [id, now],
  );
  for (const item of items.rows) await withdrawal(client, id, item.id, now);
}
export async function withdrawal(
  client: pg.PoolClient,
  source: SourceId,
  item: string,
  now: Date,
) {
  await client.query(
    "insert into beacon.source_event(source_id,item_id,kind,at) values($1,$2,'withdrawal',$3)",
    [source, item, now],
  );
}
export async function sweep(pool: pg.Pool, id: SourceId, now: Date) {
  await transaction(pool, async (client) => {
    const source = await lockScope(client, id);
    const access = checkAccess(id, source, now, true);
    await purge(
      client,
      id,
      now,
      access.reasons.includes("permission_required") ? null : source.revision,
    );
  });
}
