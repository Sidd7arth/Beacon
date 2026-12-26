import { db, json, unavailable } from "../../../web.ts";
import { health } from "../../../schema.ts";
export async function GET() {
  try {
    const ready = Object.values(await health(db())).every(Boolean);
    return json({ ready }, ready ? 200 : 503);
  } catch (e) {
    return unavailable(e);
  }
}
