import type pg from "pg";
import type { PgBoss } from "pg-boss";
import { transaction } from "./db.ts";
import { queueName } from "./schema.ts";
import { maxAttempts } from "./policy.ts";
import { log } from "./log.ts";

export async function enqueue(
  client: pg.PoolClient,
  key: string,
): Promise<string> {
  const created = await client.query(
    "insert into beacon.job_run(kind,domain_key) values('smoke',$1) on conflict do nothing returning id",
    [key],
  );
  if (!created.rowCount)
    return (
      await client.query(
        "select id from beacon.job_run where domain_key=$1 and kind='smoke'",
        [key],
      )
    ).rows[0].id;
  const id = created.rows[0].id;
  await client.query(
    "insert into beacon.outbox(event_key,topic) values($1,'smoke')",
    [id],
  );
  await client.query(
    "insert into beacon.audit_event(actor,action,target,outcome) values('owner','smoke.enqueue',$1,'accepted')",
    [id],
  );
  return id;
}

export async function dispatch(pool: pg.Pool, boss: PgBoss) {
  await transaction(pool, async (client) => {
    // A lost consumer may leave an active claim. Reopen only after the database lease expires.
    const expired = await client.query(
      `update beacon.job_run set
 state=case when epoch>=$1 or deadline<=now() then 'failed' else 'pending' end,
 last_error='lease_expired',lease_owner=null,lease_until=null
 where (state='active' and lease_until<=now()) or (state='pending' and deadline<=now())
 returning id,epoch,state`,
      [maxAttempts],
    );
    for (const r of expired.rows) {
      await client.query(
        "update beacon.job_attempt set result='expired' where run_id=$1 and ordinal=$2 and result='active'",
        [r.id, r.epoch],
      );
      if (r.state === "pending")
        await client.query(
          "update beacon.outbox set sent_at=null,next_at=now() where event_key=$1",
          [r.id],
        );
      log("smoke.expired", { run: r.id, attempt: r.epoch });
    }
    const events =
      await client.query(`select event_key from beacon.outbox join beacon.job_run on id=event_key
 where sent_at is null and next_at<=now() and state='pending' and due_at<=now() and deadline>now()
 order by next_at limit 10 for update of outbox skip locked`);
    for (const { event_key: id } of events.rows) {
      const queued = await boss.send(
        queueName,
        { id },
        { db: { executeSql: (sql, values) => client.query(sql, values) } },
      );
      if (!queued) throw Error("Queue refused event");
      await client.query(
        "update beacon.outbox set sent_at=now(),deliveries=deliveries+1 where event_key=$1",
        [id],
      );
    }
  });
}

export async function claim(pool: pg.Pool, id: string, worker: string) {
  return transaction(pool, async (client) => {
    const run = await client.query(
      `update beacon.job_run set state='active',epoch=epoch+1,lease_owner=$2,
 lease_until=now()+interval '15 seconds' where id=$1 and state='pending' and epoch<$3 and due_at<=now() and deadline>now() returning epoch`,
      [id, worker, maxAttempts],
    );
    if (!run.rowCount) return null;
    const epoch: number = run.rows[0].epoch;
    await client.query(
      "insert into beacon.job_attempt(run_id,ordinal,worker_id) values($1,$2,$3)",
      [id, epoch, worker],
    );
    return epoch;
  });
}

export async function commitEffect(
  pool: pg.Pool,
  id: string,
  worker: string,
  epoch: number,
) {
  return transaction(pool, async (client) => {
    const fenced = await client.query(
      `update beacon.job_run set state='complete',lease_until=null,lease_owner=null,last_error=null
 where id=$1 and lease_owner=$2 and epoch=$3 and state='active' and lease_until>clock_timestamp() and deadline>clock_timestamp()`,
      [id, worker, epoch],
    );
    if (!fenced.rowCount) return false;
    await client.query("insert into beacon.smoke_effect(run_id) values($1)", [
      id,
    ]);
    await client.query(
      "update beacon.job_attempt set result='complete' where run_id=$1 and ordinal=$2",
      [id, epoch],
    );
    await client.query(
      "insert into beacon.audit_event(actor,action,target,outcome) values('worker','smoke.effect',$1,'complete')",
      [id],
    );
    return true;
  });
}
