import { authenticated, db, json, unavailable } from "../../../web.ts";
import { health } from "../../../schema.ts";
export async function GET() {
  try {
    if (!(await authenticated(db(), false)))
      return json({ error: "Unauthorized" }, 401);
    const status = await health(db());
    const { rows } = await db().query(
      `select id,state,epoch,due_at,last_error from beacon.job_run order by due_at desc limit 5`,
    );
    return json({ status, runs: rows });
  } catch (e) {
    return unavailable(e);
  }
}
