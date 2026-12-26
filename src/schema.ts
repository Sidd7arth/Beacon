import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import type pg from "pg";
const dir = "db/migrations";
export const migrations = readdirSync(dir)
  .filter((name) => /^\d+_[a-z_]+\.sql$/.test(name))
  .sort()
  .map((version) => {
    const sql = readFileSync(dir + "/" + version, "utf8").replaceAll(
      "\r\n",
      "\n",
    );
    return {
      version,
      sql,
      checksum: createHash("sha256").update(sql).digest("hex"),
    };
  });
export const queueName = "beacon_smoke";
export async function applied(client: pg.PoolClient | pg.Pool) {
  const { rows } = await client.query(
    "select version,checksum from beacon.migration order by version",
  );
  if (
    !migrations.length ||
    rows.some(
      (row, i) =>
        row.version !== migrations[i]?.version ||
        row.checksum !== migrations[i]?.checksum,
    )
  )
    throw Error("Migration drift");
  return rows.length;
}
export async function health(pool: pg.Pool) {
  const status = {
    database: false,
    schema: false,
    queue: false,
    worker: false,
  };
  try {
    await pool.query("select 1");
    status.database = true;
  } catch {
    return status;
  }
  await Promise.all([
    applied(pool)
      .then((n) => {
        status.schema = n === migrations.length;
      })
      .catch(() => {
        status.schema = false;
      }),
    pool
      .query(
        "select 1 from pgboss.queue where name in ($1,'beacon_source_ingest') and paused_on is null",
        [queueName],
      )
      .then((r) => {
        status.queue = r.rowCount === 2;
      })
      .catch(() => {
        status.queue = false;
      }),
    pool
      .query(
        "select 1 from beacon.worker where beat>now()-interval '90 seconds' limit 1",
      )
      .then((r) => {
        status.worker = r.rowCount === 1;
      })
      .catch(() => {
        status.worker = false;
      }),
  ]);
  return status;
}
