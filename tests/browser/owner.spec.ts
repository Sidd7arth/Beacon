import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import https from "node:https";
import http from "node:http";
import { once } from "node:events";
import {
  readFileSync,
  existsSync,
  mkdtempSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fixture, launch, until } from "../support.ts";
import { freePort } from "../../scripts/local-db.ts";

async function tlsProxy(port: number) {
  const dir = mkdtempSync(join(tmpdir(), "beacon-tls-"));
  const key = join(dir, "key.pem"),
    cert = join(dir, "cert.pem");
  const gitSSL = "C:/Program Files/Git/usr/bin/openssl.exe";
  try {
    execFileSync(
      existsSync(gitSSL) ? gitSSL : "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        key,
        "-out",
        cert,
        "-days",
        "1",
        "-subj",
        "/CN=127.0.0.1",
      ],
      { stdio: "pipe" },
    );
    const server = https.createServer(
      { key: readFileSync(key), cert: readFileSync(cert) },
      (req, res) => {
        const upstream = http.request(
          {
            hostname: "127.0.0.1",
            port,
            path: req.url,
            method: req.method,
            headers: req.headers,
          },
          (response) => {
            res.writeHead(response.statusCode ?? 502, response.headers);
            response.pipe(res);
          },
        );
        upstream.on("error", () => {
          res.writeHead(502);
          res.end();
        });
        req.pipe(upstream);
      },
    );
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string")
      throw Error("Missing test listener");
    return {
      url: "https://127.0.0.1:" + address.port,
      stop: () => {
        server.close();
        server.closeAllConnections();
      },
    };
  } finally {
    for (const p of [key, cert]) if (existsSync(p)) unlinkSync(p);
    rmdirSync(dir);
  }
}

test("owner access, secure session, real jobs and independent outage readiness", async ({
  page,
  context,
  request,
}) => {
  const port = await freePort();
  const proxy = await tlsProxy(port);
  const url = proxy.url;
  const f = await fixture();
  const app = launch(["scripts/web.ts", "start"], {
    ...f.web,
    APP_URL: url,
    BEACON_PORT: String(port),
  });
  const worker = launch(["dist/workers/main.js"], {
    ...f.worker,
    APP_URL: url,
  });
  let closed = false;
  const headers = {
    origin: url,
    "x-beacon-request": "1",
    "idempotency-key": randomUUID(),
  };
  try {
    await until(async () => {
      if (app.child.exitCode !== null || worker.child.exitCode !== null)
        throw Error("Web or worker exited before readiness");
      try {
        return (await request.get(url + "/health/ready")).ok();
      } catch {
        return false;
      }
    }, 45000);
    expect((await request.get(url + "/api/status")).status()).toBe(401);
    expect((await request.get(url + "/api/sources")).status()).toBe(401);
    expect((await request.post(url + "/api/smoke", { headers })).status()).toBe(
      401,
    );
    expect(
      (
        await request.post(url + "/api/session", {
          data: { password: "invalid" },
        })
      ).status(),
    ).toBe(403);
    await page.goto(url);
    await expect(
      page.getByRole("heading", { name: "Sign in to Beacon" }),
    ).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: "test-results/login-desktop.png" });
    await page.setViewportSize({ width: 360, height: 780 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: "test-results/login.png" });
    await page.getByLabel("Password", { exact: true }).fill("invalid");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Check your password",
    );
    await page.screenshot({ path: "test-results/login-denied.png" });
    await page.getByLabel("Password", { exact: true }).fill(f.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(
      page.getByRole("heading", { name: "System health" }),
    ).toBeVisible();
    const session = (await context.cookies()).find(
      (c) => c.name === "__Host-beacon",
    );
    if (!session?.httpOnly || !session.secure || session.sameSite !== "Strict")
      throw Error("Missing cookie protections");
    const sourceResponse = await context.request.get(url + "/api/sources");
    expect(sourceResponse.status()).toBe(200);
    const { sources } = await sourceResponse.json();
    expect(sources).toHaveLength(7);
    for (const source of sources) {
      expect(source).toMatchObject({
        state: "permission_required",
        verified: false,
      });
      expect(source.runs[0]).toMatchObject({
        state: "skipped",
        reason: "permission_required",
        requested: 0,
      });
    }
    expect(
      (
        await context.request.post(url + "/api/smoke", {
          headers: { ...headers, origin: "https://invalid.example" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await context.request.post(url + "/api/smoke", {
          headers: { origin: url, "idempotency-key": randomUUID() },
        })
      ).status(),
    ).toBe(403);
    expect((await f.admin.query("select * from beacon.job_run")).rowCount).toBe(
      0,
    );
    await expect(page.getByText("No checks have run yet.")).toBeVisible();
    await page.setViewportSize({ width: 1220, height: 820 });
    await page.screenshot({ path: "test-results/owner-empty.png" });
    await page.setViewportSize({ width: 360, height: 780 });
    await page.getByRole("button", { name: "Run check" }).click();
    await expect(page.getByText("complete", { exact: true })).toBeVisible({
      timeout: 20000,
    });
    await page.mouse.move(0, 0);
    await page.screenshot({
      path: "test-results/owner-mobile.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 1220, height: 820 });
    await page.screenshot({ path: "test-results/owner.png" });
    const diagnostics = await context.newPage();
    const response = await diagnostics.goto(url + "/api/sources");
    expect(response?.status()).toBe(200);
    // Chrome's JSON viewer exposes its Pretty-print control via keyboard.
    await diagnostics.setViewportSize({ width: 800, height: 900 });
    await diagnostics.keyboard.press("Tab");
    await diagnostics.keyboard.press("Space");
    await diagnostics.keyboard.press("Home");
    await diagnostics.screenshot({
      path: "test-results/sources.png",
      fullPage: true,
    });
    await diagnostics.close();
    const cookie = session.name + "=" + session.value;
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(
      page.getByRole("heading", { name: "Sign in to Beacon" }),
    ).toBeVisible();
    expect(
      (
        await request.get(url + "/api/status", { headers: { cookie } })
      ).status(),
    ).toBe(401);
    expect(
      (
        await f.admin.query(
          "select * from beacon.audit_event where outcome in ('ok','accepted','complete')",
        )
      ).rowCount,
    ).toBe(4);
    // A second successful sign-in must invalidate the previous session.
    const signInAgain = () =>
      context.request.post(url + "/api/session", {
        headers,
        data: { password: f.password },
      });
    expect((await signInAgain()).status()).toBe(200);
    const prior = (await context.cookies()).find(
      (c) => c.name === session.name,
    );
    if (!prior) throw Error("Missing session before rotation");
    expect((await signInAgain()).status()).toBe(200);
    expect(
      (
        await request.get(url + "/api/status", {
          headers: { cookie: prior.name + "=" + prior.value },
        })
      ).status(),
    ).toBe(401);
    expect((await context.request.get(url + "/api/status")).status()).toBe(200);
    // Verify both time limits independently without waiting for a real expiry.
    for (const clause of [
      "last_seen=now()-interval '31 minutes'",
      "expires_at=now()-interval '1 second'",
    ]) {
      const login = await context.request.post(url + "/api/session", {
        headers,
        data: { password: f.password },
      });
      expect(login.status()).toBe(200);
      expect((await context.request.get(url + "/api/status")).status()).toBe(
        200,
      );
      await f.admin.query("update beacon.session set " + clause);
      expect((await context.request.get(url + "/api/status")).status()).toBe(
        401,
      );
    }
    for (let n = 0; n < 6; n++) {
      const bad = await request.post(url + "/api/session", {
        headers,
        data: { password: "canary-no-log" },
      });
      expect(bad.status()).toBe(n < 5 ? 401 : 429);
    }
    await f.close();
    closed = true;
    expect((await request.get(url + "/health/ready")).status()).toBe(503);
    expect((await request.get(url + "/health/live")).status()).toBe(200);
    const logs = app.output() + worker.output();
    for (const value of [
      session.value,
      f.password,
      f.web.OWNER_VERIFIER_B64,
      f.db.web,
      f.db.worker,
      "canary-no-log",
    ]) {
      if (logs.includes(value)) throw Error("Sensitive log content");
    }
  } finally {
    await Promise.all([app.kill(), worker.kill()]);
    proxy.stop();
    if (!closed) await f.close();
  }
});
