import pg from "pg";
import { connection } from "./config.ts";
import { failure } from "./log.ts";
export function poolFor(url: string) {
  const pool = new pg.Pool({
    ...connection(url),
    statement_timeout: 8000,
    idle_in_transaction_session_timeout: 10000,
  });
  pool.on("error", (e) => failure("db.pool.error", e));
  return pool;
}
export async function transaction<T>(
  pool: pg.Pool,
  fn: (client: pg.PoolClient) => Promise<T>,
) {
  const client = await pool.connect();
  let broken = false;
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (e) {
    try {
      await client.query("rollback");
    } catch (err) {
      broken = true;
      failure("db.rollback.error", err);
    }
    throw e;
  } finally {
    client.release(broken);
  }
}
