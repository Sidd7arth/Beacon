import { z } from "zod";
import { authenticated, csrf, db, json, unavailable } from "../../../web.ts";
import { transaction } from "../../../db.ts";
import { enqueue } from "../../../jobs.ts";
export async function POST(request: Request) {
  if (!csrf(request)) return json({ error: "Forbidden" }, 403);
  const key = z.uuid().safeParse(request.headers.get("idempotency-key"));
  if (!key.success) return json({ error: "Expected UUID key" }, 400);
  try {
    return await transaction(db(), async (client) => {
      if (!(await authenticated(client)))
        return json({ error: "Unauthorized" }, 401);
      const id = await enqueue(client, key.data);
      return json({ id }, 202);
    });
  } catch (e) {
    return unavailable(e);
  }
}
