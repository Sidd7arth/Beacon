import type pg from "pg";
import { z } from "zod";
import { transaction } from "../db.ts";
import { failure, log } from "../log.ts";
import {
  checkAccess,
  nativeId,
  pageSchema,
  SourceError,
  type Connector,
  type Page,
  type SourceId,
} from "./contract.ts";
import {
  hour,
  leaseMs,
  lockScope,
  maxPages,
  purge,
  withdrawal,
  type Connectors,
} from "./store.ts";

type Run = {
  id: string;
  source_id: SourceId;
  state: string;
  epoch: number;
  lease_until: Date | null;
  deadline: Date;
  due_at: Date;
  requested: number;
  checked_removals: boolean;
  transport: Connector["kind"] | null;
  policy_revision: number;
};
type Lock = { id: string; epoch: number; source: SourceId };
type CheckItem = { id: string; native_id: string };
const recheckSchema = z.strictObject({
  present: z.array(nativeId).max(30),
  remaining: z.int().nonnegative().optional(),
  resumeAt: z.int().positive().optional(),
});

async function lockRun(client: pg.PoolClient, id: string) {
  return (
    await client.query<Run>(
      "select * from beacon.source_run where id=$1 for update",
      [id],
    )
  ).rows[0];
}
async function fenced(client: pg.PoolClient, lease: Lock, now: Date) {
  const r = await lockRun(client, lease.id);
  if (
    !r ||
    r.state !== "running" ||
    r.epoch !== lease.epoch ||
    !r.lease_until ||
    r.lease_until <= now ||
    r.deadline <= now
  )
    return null;
  return r;
}
async function close(
  client: pg.PoolClient,
  r: Run,
  state: string,
  reason: string | null,
) {
  await client.query(
    "update beacon.source_run set state=$2,reason=$3,lease_until=null where id=$1",
    [r.id, state, reason],
  );
  await client.query(
    "update beacon.source set last_state=$2,last_reason=$3 where id=$1",
    [r.source_id, state, reason],
  );
}
async function begin(pool: pg.Pool, id: string, now: Date) {
  return transaction(pool, async (client) => {
    const r = await lockRun(client, id);
    if (
      !r ||
      r.state !== "pending" ||
      r.epoch >= 3 ||
      r.deadline <= now ||
      r.due_at > now
    )
      return null;
    await client.query(
      "update beacon.source_run set state='running',epoch=epoch+1,lease_until=$2 where id=$1",
      [id, new Date(+now + leaseMs)],
    );
    return { id, epoch: r.epoch + 1, source: r.source_id };
  });
}

async function reserve(
  pool: pg.Pool,
  lease: Lock,
  connector: Connector | undefined,
  now: Date,
) {
  return transaction(pool, async (client) => {
    const r = await fenced(client, lease, now);
    if (!r) return null;
    const s = await lockScope(client, r.source_id);
    const access = checkAccess(s.id, s, now, !!connector);
    if (
      access.state ||
      r.policy_revision !== s.revision ||
      !s.scope ||
      !connector ||
      (r.transport && r.transport !== connector.kind)
    ) {
      await close(
        client,
        r,
        access.state ?? "permission_required",
        "access_changed",
      );
      return null;
    }
    if (r.requested >= maxPages) {
      await close(client, r, "degraded", "page_budget");
      return null;
    }
    const limit = s.daily_requests ?? 0;
    const quota = await client.query(
      `insert into beacon.source_quota(source_id,day,requests)
   select $1,($2::timestamptz at time zone 'UTC')::date,1 where $3::int>0
   on conflict(source_id,day) do update set requests=source_quota.requests+1
   where source_quota.requests<$3 returning requests`,
      [s.id, now, limit],
    );
    if (!quota.rowCount) {
      const tomorrow = new Date(now);
      tomorrow.setUTCHours(24, 0, 0, 0);
      await client.query("update beacon.source set hold_until=$2 where id=$1", [
        s.id,
        tomorrow,
      ]);
      await close(client, r, "rate_limited", "local_quota");
      return null;
    }
    // Reserve and persist deadlines before leaving the transaction.
    await client.query(
      "update beacon.source_run set requested=requested+1,lease_until=$2,transport=$3 where id=$1",
      [r.id, new Date(+now + leaseMs), connector.kind],
    );
    await client.query(
      `update beacon.source set next_due=greatest(next_due,$2::timestamptz+cadence_seconds*interval '1 second')
    where id=$1 and $3`,
      [s.id, now, r.requested === 0],
    );
    const samePolicy = s.window_policy === s.revision;
    const through =
      samePolicy && s.window_end !== null
        ? Number(s.window_end)
        : Math.floor(+now / 1000);
    const completed =
      samePolicy && s.completed_through !== null
        ? Number(s.completed_through)
        : null;
    const from =
      samePolicy && s.window_start !== null
        ? Number(s.window_start)
        : Math.max(
            through - 86400,
            completed === null
              ? through - (connector.initialWindowSeconds ?? 3900)
              : completed - 300,
          );
    if (!samePolicy || s.window_end === null) {
      await client.query(
        `update beacon.source set window_start=$2, window_end=$3,cursor=1,window_policy=$4,
    cursor_reset=false,completed_through=$5,gaps=gaps+$6,verified=case when $7 then verified else false end,
    last_state=case when $7 then last_state end,last_reason=case when $7 then last_reason end,
    quota_remaining=case when $7 then quota_remaining end,
    last_success=case when $7 then last_success else null end where id=$1`,
        [
          s.id,
          from,
          through,
          s.revision,
          completed,
          completed !== null && from > completed ? 1 : 0,
          samePolicy,
        ],
      );
    }
    const checks = r.checked_removals
      ? []
      : (
          await client.query<CheckItem>(
            `select i.id,i.native_id from beacon.source_item i
   where i.source_id=$1 and i.policy_revision=$2 and i.namespace=$4 and exists
     (select 1 from beacon.source_evidence e where e.item_id=i.id and e.expires_at>$3 and e.live=$5)
   order by i.last_checked,i.id limit $6`,
            [
              s.id,
              s.revision,
              now,
              connector.namespace,
              connector.kind === "live",
              connector.recheckLimit ?? 30,
            ],
          )
        ).rows;
    if (!checks.length && !r.checked_removals)
      await client.query(
        "update beacon.source_run set checked_removals=true where id=$1",
        [r.id],
      );
    return {
      from,
      through,
      page: samePolicy ? (s.cursor ?? 1) : 1,
      remainingRequests: Math.min(
        maxPages - r.requested,
        limit - quota.rows[0].requests + 1,
      ),
      scope: s.scope,
      checks,
      deadline: r.deadline,
    };
  });
}
async function saveReference(
  client: pg.PoolClient,
  r: Run,
  connector: Connector,
  item: Page["items"][number],
  now: Date,
  expires: Date,
) {
  // Live adapters construct canonical links from validated upstream identity.
  const { rows } = await client.query<{ id: string }>(
    `insert into beacon.source_item(source_id,namespace,native_id,canonical_url,policy_revision,last_checked)
   values($1,$2,$3,$4,$5,$6) on conflict(source_id,namespace,native_id) do update set last_checked=excluded.last_checked
   returning id`,
    [
      r.source_id,
      connector.namespace,
      item.id,
      item.url,
      r.policy_revision,
      now,
    ],
  );
  const itemId = rows[0].id;
  const revision = await client.query<{ id: string }>(
    `insert into beacon.source_evidence(item_id,revision_key,published_at,updated_at,observed_at,expires_at,live)
   values($1,$2,to_timestamp($3),to_timestamp($4),$5,$6,$7) on conflict(item_id,revision_key) do nothing returning id`,
    [
      itemId,
      String(item.updated),
      item.created,
      item.updated,
      now,
      expires,
      connector.kind === "live",
    ],
  );
  if (!revision.rows[0]) return 0;
  await client.query(
    "insert into beacon.source_event(source_id,item_id,evidence_id,kind,at) values($1,$2,$3,'revision',$4)",
    [r.source_id, itemId, revision.rows[0].id, now],
  );
  return 1;
}
type Result =
  | { page: Page }
  | { recheck: z.infer<typeof recheckSchema>; checked: CheckItem[] };

async function commit(
  pool: pg.Pool,
  lease: Lock,
  connector: Connector,
  result: Result,
  now: Date,
) {
  return transaction(pool, async (client) => {
    const r = await fenced(client, lease, now);
    if (!r) return false;
    const s = await lockScope(client, r.source_id);
    const { reasons } = checkAccess(s.id, s, now, true);
    if (
      reasons.includes("permission_required") ||
      reasons.includes("disabled") ||
      s.revision !== r.policy_revision
    ) {
      await purge(
        client,
        s.id,
        now,
        reasons.includes("permission_required") ? null : s.revision,
      );
      await close(client, r, "permission_required", "access_changed");
      return false;
    }
    const info = "page" in result ? result.page : result.recheck;
    const hold =
      info.resumeAt && info.resumeAt > +now ? new Date(info.resumeAt) : null;
    await client.query(
      "update beacon.source set quota_remaining=$2,hold_until=greatest(hold_until,$3) where id=$1",
      [s.id, info.remaining ?? null, hold],
    );
    let complete = false;
    if ("page" in result) {
      let count = 0;
      const expires = new Date(
        Math.min(+s.expires_at!, +now + (s.retention_seconds ?? 0) * 1000),
      );
      // A new policy never inherits items from the previous grant.
      await purge(client, s.id, now, s.revision);
      for (const item of result.page.items)
        count += await saveReference(client, r, connector, item, now, expires);
      await client.query(
        "update beacon.source_run set pages=pages+1,seen=seen+$2,revisions=revisions+$3 where id=$1",
        [r.id, result.page.items.length, count],
      );
      complete = !result.page.more;
      await client.query(
        `update beacon.source set cursor=case when $2 then null else cursor+1 end,
    completed_through=case when $2 then window_end else completed_through end,
    window_start=case when $2 then null else window_start end,window_end=case when $2 then null else window_end end,
    checkpoint_revision=checkpoint_revision+1 where id=$1`,
        [s.id, complete],
      );
    } else {
      const present = new Set(result.recheck.present);
      let removed = 0;
      for (const item of result.checked) {
        if (present.has(item.native_id)) {
          await client.query(
            "update beacon.source_item set last_checked=$2 where id=$1",
            [item.id, now],
          );
        } else if (
          (
            await client.query("delete from beacon.source_item where id=$1", [
              item.id,
            ])
          ).rowCount
        ) {
          await withdrawal(client, s.id, item.id, now);
          removed++;
        }
      }
      await client.query(
        "update beacon.source_run set checked_removals=true,removed=removed+$2 where id=$1",
        [r.id, removed],
      );
    }
    if (complete) {
      await client.query(
        "update beacon.source set last_success=$2,verified=$3 where id=$1",
        [s.id, now, connector.kind === "live"],
      );
      await close(
        client,
        r,
        hold
          ? "rate_limited"
          : connector.kind === "live"
            ? "connected"
            : "fixture_ok",
        hold ? "provider_backoff" : null,
      );
      return false;
    }
    if (hold) {
      await close(client, r, "rate_limited", "provider_backoff");
      return false;
    }
    return true;
  });
}
async function fail(pool: pg.Pool, lease: Lock, error: unknown, now: Date) {
  const reason = error instanceof SourceError ? error.reason : "upstream_error";
  await transaction(pool, async (client) => {
    const r = await fenced(client, lease, now);
    if (!r) return;
    const s = await lockScope(client, r.source_id);
    if (reason === "cursor_expired") {
      if (!s.cursor_reset) {
        await client.query(
          "update beacon.source set cursor=1,cursor_reset=true,checkpoint_revision=checkpoint_revision+1 where id=$1",
          [s.id],
        );
        await close(client, r, "degraded", "cursor_replay");
      } else {
        await client.query("update beacon.source set gaps=gaps+1 where id=$1", [
          s.id,
        ]);
        await close(client, r, "degraded", "cursor_attention");
      }
      return;
    }
    if (reason === "inaccessible") {
      await client.query("update beacon.source set gaps=gaps+1 where id=$1", [
        s.id,
      ]);
      await close(client, r, "degraded", "inaccessible");
      return;
    }
    if (reason === "rate_limited") {
      const hint = error instanceof SourceError ? error.resumeAt : undefined;
      const until = new Date(Math.max(+now + hour, hint ?? 0));
      await client.query(
        "update beacon.source set hold_until=greatest(hold_until,$2) where id=$1",
        [s.id, until],
      );
    }
    await close(
      client,
      r,
      reason === "rate_limited" || reason === "permission_required"
        ? reason
        : "error",
      reason,
    );
  });
}

export async function ingest(
  pool: pg.Pool,
  id: string,
  connectors: Connectors,
  signal: AbortSignal,
  clock = () => new Date(),
) {
  const lease = await begin(pool, id, clock());
  if (!lease) return;
  const connector = connectors[lease.source];
  while (!signal.aborted) {
    const request = await reserve(pool, lease, connector, clock());
    if (!request || !connector) return;
    const bounded = AbortSignal.any([
      signal,
      AbortSignal.timeout(
        Math.min(10000, Math.max(1, +request.deadline - +clock())),
      ),
    ]);
    let result: Result;
    try {
      if (request.checks.length) {
        const checked = request.checks;
        const ids = checked.map((item) => item.native_id);
        const recheck = recheckSchema.parse(
          await connector.recheck(ids, bounded),
        );
        if (recheck.present.some((item) => !ids.includes(item)))
          throw new SourceError("invalid_response");
        result = { recheck, checked };
      } else {
        result = {
          page: pageSchema.parse(
            await connector.fetchPage({ ...request, signal: bounded }),
          ),
        };
      }
    } catch (error) {
      if (signal.aborted) return; // Preserve the window for a replacement worker.
      if (error instanceof SourceError)
        log("source.request.failed", { run: id, code: error.reason });
      else failure("source.request.failed", error);
      await fail(pool, lease, error, clock());
      return;
    }
    if (
      signal.aborted ||
      !(await commit(pool, lease, connector, result, clock()))
    )
      return;
  }
}
