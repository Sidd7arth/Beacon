import { z } from "zod";
import { csrf, json, login, logout, unavailable } from "../../../web.ts";
export async function POST(request: Request) {
  if (!csrf(request)) return json({ error: "Forbidden" }, 403);
  if (request.headers.get("content-type") !== "application/json")
    return json({ error: "Use JSON" }, 415);
  const n = Number(request.headers.get("content-length"));
  if (!n || n > 2048 || n < 0)
    return json({ error: "Invalid request length" }, 413);
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const parsed = z
    .strictObject({ password: z.string().min(1).max(128) })
    .safeParse(data);
  if (!parsed.success) return json({ error: "Invalid sign-in request" }, 400);
  try {
    return await login(parsed.data.password);
  } catch (e) {
    return unavailable(e);
  }
}
export async function DELETE(request: Request) {
  if (!csrf(request)) return json({ error: "Forbidden" }, 403);
  try {
    return await logout();
  } catch (e) {
    return unavailable(e);
  }
}
