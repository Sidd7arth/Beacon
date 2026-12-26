import { spawn, execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { localDB } from "../scripts/local-db.ts";
import { poolFor } from "../src/db.ts";
import { hash, argon2id } from "argon2";
import { randomBytes } from "node:crypto";
export const base = {
  APP_URL: "http://127.0.0.1:3000",
  APP_TIMEZONE: "Asia/Kolkata",
};
export function isolated(url: string) {
  const u = new URL(url);
  if (
    u.hostname !== "127.0.0.1" ||
    u.pathname !== "/beacon_test" ||
    u.search ||
    u.protocol !== "postgresql:"
  )
    throw Error("Unsafe test target");
  return url;
}
export function migrate(url: string) {
  return execFileSync(process.execPath, ["scripts/migrate.ts"], {
    env: { ...process.env, MIGRATION_DATABASE_URL: isolated(url) },
    encoding: "utf8",
    stdio: "pipe",
    timeout: 40000,
  });
}
export async function fixture() {
  const db = await localDB(true);
  try {
    const first = migrate(db.migration),
      second = migrate(db.migration);
    const admin = poolFor(isolated(db.migration));
    const password = randomBytes(24).toString("hex");
    const verifier = await hash(password, {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
      type: argon2id,
    });
    const web = {
      ...base,
      DATABASE_URL: isolated(db.web),
      OWNER_VERIFIER_B64: Buffer.from(verifier).toString("base64"),
    };
    const worker = { ...base, DATABASE_URL: isolated(db.worker) };
    return {
      db,
      admin,
      web,
      worker,
      password,
      first,
      second,
      async close() {
        await admin.end();
        db.stop();
      },
    };
  } catch (e) {
    db.stop();
    throw e;
  }
}
export async function until(predicate: () => Promise<boolean>, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await predicate()) return;
    await delay(250);
  }
  throw Error("Condition timed out");
}
export function launch(
  args: string[],
  environment: Record<string, string | undefined>,
) {
  const child = spawn(process.execPath, args, {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...environment, NEXT_TELEMETRY_DISABLED: "1" },
  });
  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  return {
    child,
    output: () => output,
    async kill() {
      if (child.exitCode === null && child.signalCode === null) {
        const done = new Promise<void>((resolve) =>
          child.once("exit", () => resolve()),
        );
        child.kill("SIGKILL");
        await done;
      }
    },
  };
}
