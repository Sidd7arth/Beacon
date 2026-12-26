import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { verify } from "argon2";
import type pg from "pg";
import { webConfig } from "./config.ts";
import { poolFor, transaction } from "./db.ts";
import { failure } from "./log.ts";
const globals = globalThis as typeof globalThis & { beaconPool?: pg.Pool };
export function db() {
  return (globals.beaconPool ??= poolFor(webConfig().DATABASE_URL));
}
const cookie = "__Host-beacon";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export function json(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
export function unavailable(e: unknown) {
  failure("web.request.failed", e);
  return json({ error: "Service unavailable" }, 503);
}
export function csrf(request: Request) {
  return (
    request.headers.get("origin") === webConfig().APP_URL &&
    request.headers.get("x-beacon-request") === "1" &&
    request.headers.get("sec-fetch-site") !== "cross-site"
  );
}
export async function authenticated(
  client: pg.PoolClient | pg.Pool = db(),
  touch = true,
) {
  const raw = (await cookies()).get(cookie)?.value;
  if (!raw || !/^[a-f0-9]{64}$/.test(raw)) return false;
  const result = await client.query(
    `${touch ? "update beacon.session s set last_seen=now() from beacon.owner o" : "select 1 from beacon.session s, beacon.owner o"}
 where s.digest=$1 and s.owner_id=o.id and s.epoch=o.credential_epoch and s.epoch=$2
 and s.revoked_at is null and s.expires_at>now() and s.last_seen>now()-interval '30 minutes'`,
    [digest(raw), digest(webConfig().OWNER_VERIFIER_B64)],
  );
  return result.rowCount === 1;
}
const options = {
  httpOnly: true,
  secure: true,
  sameSite: "strict" as const,
  path: "/",
};
export async function login(password: string) {
  const verifier = webConfig().OWNER_VERIFIER_B64;
  const prior = (await cookies()).get(cookie)?.value;
  const token = randomBytes(32).toString("hex");
  const status = await transaction(db(), async (client) => {
    // Serialize checks for the single account, including the password hash work.
    const count =
      await client.query(`insert into beacon.login_limit(bucket,attempts) values('owner',1)
 on conflict(bucket) do update set attempts=case when login_limit.start_at<=now()-interval '15 minutes' then 1 else login_limit.attempts+1 end,
 start_at=case when login_limit.start_at<=now()-interval '15 minutes' then now() else login_limit.start_at end returning attempts`);
    const limited = count.rows[0].attempts > 5;
    if (limited || !(await verify(verifier, password))) {
      await client.query(
        "insert into beacon.audit_event(actor,action,outcome) values('anonymous','login',$1)",
        [limited ? "limited" : "denied"],
      );
      return limited ? 429 : 401;
    }
    await client.query("delete from beacon.login_limit");
    const epoch = digest(verifier);
    await client.query(
      "update beacon.owner set credential_epoch=$1 where id=1",
      [epoch],
    );
    await client.query(
      "delete from beacon.session where epoch<>$1 or expires_at<=now() or revoked_at is not null or digest=$2",
      [epoch, digest(prior ?? "")],
    );
    await client.query(
      "insert into beacon.session(digest,epoch,expires_at) values($1,$2,now()+interval '12 hours')",
      [digest(token), epoch],
    );
    await client.query(
      "insert into beacon.audit_event(actor,action,outcome) values('owner','login','ok')",
    );
    return 200;
  });
  if (status !== 200)
    return json(
      {
        error:
          status === 429
            ? "Too many attempts. Try again in 15 minutes."
            : "Sign-in failed.",
      },
      status,
    );
  const response = json({ ok: true });
  response.cookies.set(cookie, token, { ...options, maxAge: 43200 });
  return response;
}
export async function logout() {
  const raw = (await cookies()).get(cookie)?.value;
  const ok = await transaction(db(), async (client) => {
    if (!raw || !(await authenticated(client))) return false;
    await client.query(
      "update beacon.session set revoked_at=now() where digest=$1",
      [digest(raw)],
    );
    await client.query(
      "insert into beacon.audit_event(actor,action,outcome) values('owner','logout','ok')",
    );
    return true;
  });
  const response = json({ ok }, ok ? 200 : 401);
  response.cookies.set(cookie, "", { ...options, maxAge: 0 });
  return response;
}
