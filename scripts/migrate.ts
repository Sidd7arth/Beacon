import { PgBoss } from "pg-boss";
import { connection, migrationConfig } from "../src/config.ts";
import { log, failure } from "../src/log.ts";
import { poolFor, transaction } from "../src/db.ts";
import { migrations, applied, queueName } from "../src/schema.ts";
import { retryLimit } from "../src/policy.ts";
import { discoveryQueue } from "../src/sources/store.ts";
const url = migrationConfig().MIGRATION_DATABASE_URL;
const pool = poolFor(url);
const boss = new PgBoss({
  ...connection(url),
  supervise: false,
  schedule: false,
});
boss.on("error", (e) => failure("queue.schema.error", e));
try {
  await transaction(pool, async (client) => {
    await client.query("select pg_advisory_xact_lock(745310)");
    await client.query("create schema if not exists beacon");
    await client.query(
      "create table if not exists beacon.migration(version text primary key,checksum text not null,applied_at timestamptz not null default now())",
    );
    const count = await applied(client);
    for (const { sql, version, checksum } of migrations.slice(count)) {
      await client.query(sql);
      await client.query(
        "insert into beacon.migration(version,checksum) values($1,$2)",
        [version, checksum],
      );
    }
    log("migration.pending", { attempt: migrations.length - count });
  });
  await boss.start();
  await boss.createQueue(queueName, {
    retryLimit,
    retryDelay: 5,
    expireInSeconds: 30,
  });
  await boss.createQueue(discoveryQueue, { retryLimit, expireInSeconds: 920 });
  await pool.query(`grant usage on schema pgboss to beacon_worker,beacon_web;
 grant select,insert,update,delete on all tables in schema pgboss to beacon_worker;
 grant usage,select on all sequences in schema pgboss to beacon_worker;
 grant select on pgboss.queue to beacon_web;`);
  const vector = await pool.query(
    "select 1 from pg_available_extensions where name='vector'",
  );
  log("vector.available", { ok: !!vector.rowCount });
  log("migration.ready", { ok: true });
} catch (error) {
  failure(
    error instanceof Error && error.message === "Migration drift"
      ? "migration.drift"
      : "migration.failed",
    error,
  );
  process.exitCode = 1;
} finally {
  await boss.stop();
  await pool.end();
}
