import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hash, argon2id } from "argon2";
import { localDB } from "./local-db.ts";
import { failure } from "../src/log.ts";

async function provision() {
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  if (
    ["web", "worker", "migrate"].some((key) =>
      existsSync(".local/" + key + ".env"),
    )
  )
    throw Error("Already provisioned");
  let password = process.env.BEACON_SETUP_PASSWORD;
  delete process.env.BEACON_SETUP_PASSWORD;
  if (!password) {
    if (!process.stdin.isTTY) throw Error("Password input missing");
    const rl = createInterface({
      input: process.stdin,
      output: new Writable({
        write(_c, _e, cb) {
          cb();
        },
      }),
      terminal: true,
    });
    try {
      process.stdout.write(
        "Choose owner password (16–128 characters, hidden): ",
      );
      password = await rl.question("");
      process.stdout.write("\nConfirm password: ");
      if (password !== (await rl.question("")))
        throw Error("Password mismatch");
    } finally {
      rl.close();
      process.stdout.write("\n");
    }
  }
  if (password.length < 16 || password.length > 128)
    throw Error("Password length invalid");
  const verifier = Buffer.from(
    await hash(password, {
      type: argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    }),
  ).toString("base64");
  const db = await localDB(false);
  function save(key: string, data: string) {
    writeFileSync(".local/" + key + ".env", data + "\n", {
      mode: 0o600,
      flag: "wx",
    });
  }
  const common =
    "APP_TIMEZONE=Asia/Kolkata\nAPP_URL=http://127.0.0.1:3000\nDATABASE_URL=";
  save("migrate", "MIGRATION_DATABASE_URL=" + db.migration);
  save("worker", common + db.worker);
  save("web", common + db.web + "\nOWNER_VERIFIER_B64=" + verifier);
  console.log("Local PostgreSQL ready. Run npm run db:migrate.");
}
provision().catch((err) => {
  failure("local.setup.failed", err);
  console.error(
    "Check password length and confirmation, Docker, postgres:17-alpine, and existing beacon_dev or .local/*.env. Setup never overwrites an existing environment.",
  );
  process.exitCode = 1;
});
