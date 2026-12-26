import { authenticated, db, json, unavailable } from "../../../web.ts";
import { status } from "../../../sources/store.ts";
export async function GET() {
  try {
    const pool = db();
    if (!(await authenticated(pool, false)))
      return json({ error: "Unauthorized" }, 401);
    return json({ sources: await status(pool) });
  } catch (error) {
    return unavailable(error);
  }
}
