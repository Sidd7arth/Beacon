import { it, expect, vi } from "vitest";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { webConfig, workerConfig } from "../../src/config.ts";
import { runProvider } from "../../src/policy.ts";
import { base, isolated } from "../support.ts";
const valid = {
  ...base,
  DATABASE_URL: "postgresql://beacon_worker:canary@127.0.0.1/beacon_test",
};
it("requires role-specific variables without echoing secrets", () => {
  expect(workerConfig(valid)).toEqual(valid);
  for (const BEACON_PORT of ["0", "1.5", "65536", "invalid"]) {
    expect(() => webConfig({ ...valid, BEACON_PORT })).toThrow(/BEACON_PORT/);
  }
  expect(() =>
    webConfig({
      ...valid,
      DATABASE_URL: valid.DATABASE_URL.replace("beacon_worker", "beacon_web"),
    }),
  ).toThrow(/^Invalid configuration: OWNER_VERIFIER_B64$/);
  expect(() =>
    workerConfig({
      ...valid,
      DATABASE_URL: valid.DATABASE_URL.replace(
        "beacon_worker",
        "beacon_migrate",
      ),
    }),
  ).toThrow(/DATABASE_URL/);
  expect(() => workerConfig(base)).toThrow(/DATABASE_URL/);
  expect(() => workerConfig({ ...valid, APP_TIMEZONE: "UTC" })).toThrow(
    /APP_TIMEZONE/,
  );
  expect(() => workerConfig({ ...valid, DATABASE_URL: "canary" })).toThrow(
    /^Invalid configuration: DATABASE_URL$/,
  );
  expect(() =>
    workerConfig({ ...valid, APP_URL: "http://example.com" }),
  ).toThrow(/APP_URL/);
});
it("refuses unsafe test targets", () => {
  expect(isolated(valid.DATABASE_URL)).toBe(valid.DATABASE_URL);
  for (const url of [
    "postgresql://db.example/beacon_test",
    "postgresql://127.0.0.1/beacon_dev",
    "postgresql://127.0.0.1/beacon_test?host=db.example",
  ])
    expect(() => isolated(url)).toThrow();
});
it("rejects missing storage and wrong timezones at both process entry points", () => {
  for (const file of ["workers/main.ts", "scripts/web.ts"]) {
    const env = {
      ...process.env,
      ...valid,
      DATABASE_URL: valid.DATABASE_URL.replace(
        "beacon_worker",
        file.startsWith("workers") ? "beacon_worker" : "beacon_web",
      ),
    };
    for (const field of ["DATABASE_URL", "APP_TIMEZONE"]) {
      const run = spawnSync(process.execPath, [resolve(file), "start"], {
        cwd: tmpdir(),
        encoding: "utf8",
        timeout: 8000,
        env: {
          ...env,
          [field]: field === "DATABASE_URL" ? undefined : "UTC",
          OWNER_VERIFIER_B64: "bad-verifier-canary",
        },
      });
      expect(run.status).toBe(1);
      expect(run.stderr).toContain("Invalid configuration: " + field);
      expect(run.stderr).not.toContain("canary");
    }
  }
}, 35000);
it("never dispatches an unapproved or billable request", async () => {
  const invoke = vi.fn();
  const request = { approved: false, maximumMinor: 0, provider: { invoke } };
  expect((await runProvider(request)).state).toBe("permission_required");
  for (const price of [1, -1, NaN, Infinity])
    expect(
      (await runProvider({ ...request, approved: true, maximumMinor: price }))
        .state,
    ).toBe("budget_blocked");
  expect((await runProvider({ approved: true, maximumMinor: 0 })).state).toBe(
    "not_configured",
  );
  expect(invoke).not.toHaveBeenCalled();
});
