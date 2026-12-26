"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";

const snapshot = z.object({
  status: z.object({
    database: z.boolean(),
    schema: z.boolean(),
    queue: z.boolean(),
    worker: z.boolean(),
  }),
  runs: z.array(
    z.object({
      id: z.uuid(),
      state: z.string(),
      epoch: z.number(),
      due_at: z.string(),
      last_error: z.string().nullable(),
    }),
  ),
});
const names = {
  database: "PostgreSQL",
  schema: "Migrations",
  queue: "Job queue",
  worker: "Worker heartbeat",
};
const headers = { "x-beacon-request": "1" };

function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden>
        <circle cx="18" cy="18" r="4" fill="currentColor" />
        {[10, 16].map((r) => (
          <path
            key={r}
            d={`M${18 - r * 0.7} ${18 - r * 0.71} a${r} ${r} 0 0 0 0 ${2 * r * 0.71} M${18 + r * 0.7} ${18 - r * 0.71} a${r} ${r} 0 0 1 0 ${2 * r * 0.71}`}
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        ))}
      </svg>
      Beacon
    </div>
  );
}

function SignIn() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, show] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const password = new FormData(e.currentTarget).get("password");
    try {
      const result = await fetch("/api/session", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (result.ok) {
        location.replace("/");
        return;
      }
      setError(
        result.status === 429
          ? "Too many attempts. Try again in 15 minutes."
          : result.status === 401
            ? "Check your password and try again."
            : "Unable to sign in. Check your workspace configuration.",
      );
    } catch {
      setError("Cannot reach Beacon. Try again.");
    }
    setBusy(false);
  }
  return (
    <main className="signin">
      <section className="field">
        <Brand />
        <svg className="map" viewBox="0 0 600 600" fill="none" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <circle
              key={i}
              cx="300"
              cy="300"
              r={i * 24 + 32}
              stroke="currentColor"
              opacity={0.42 - i * 0.025}
            />
          ))}
          <path
            d="M300 300L565 61A357 357 0 0 1 645 206Z"
            fill="#b0efd0"
            opacity=".15"
          />
          <path d="M300 300L565 61" stroke="#bbf8d8" />
          <path
            d="M300 15V585M15 300H585"
            stroke="currentColor"
            opacity=".3"
            strokeDasharray="2 6"
          />
          {[
            [300, 300, 8],
            [439, 175, 5],
            [178, 408, 3],
            [202, 202, 3],
          ].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill="#cef9af" />
          ))}
        </svg>
        <footer>Opportunity intelligence</footer>
      </section>
      <section className="entry">
        <form method="post" action="/api/session" onSubmit={submit}>
          <div className="eyebrow">Private workspace</div>
          <h1>Sign in to Beacon</h1>
          <p>Enter your owner password to continue.</p>
          <label htmlFor="password">Password</label>
          <div className="password">
            <input
              required
              id="password"
              autoComplete="current-password"
              type={visible ? "text" : "password"}
              name="password"
              maxLength={128}
            />
            <button
              type="button"
              className="show"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => show(!visible)}
            >
              {visible ? "Hide" : "Show"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <span aria-hidden>→</span>
          </button>
        </form>
      </section>
    </main>
  );
}

function Workspace() {
  const [data, setData] = useState<z.infer<typeof snapshot>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, update] = useState(0);
  useEffect(() => {
    let active = true;
    async function read() {
      try {
        const r = await fetch("/api/status", { cache: "no-store" });
        if (!active) return;
        if (r.status === 401) {
          location.replace("/");
          return;
        }
        const next = snapshot.parse(await r.json());
        if (active) setData(next);
      } catch {
        if (active) setData(undefined);
      }
    }
    void read();
    const timer = setInterval(read, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refresh]);
  async function action(logout = false) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(logout ? "/api/session" : "/api/smoke", {
        method: logout ? "DELETE" : "POST",
        headers: { ...headers, "idempotency-key": crypto.randomUUID() },
      });
      if (response.status === 401 || (logout && response.ok)) {
        location.replace("/");
        return;
      }
      if (!response.ok) throw Error();
      update((n) => n + 1);
    } catch {
      setError("Request failed. Check the connection and try again.");
    }
    setBusy(false);
  }
  return (
    <>
      <header>
        <Brand />
        <nav>
          <a href="#services">Services</a>
          <a href="#runs">Checks</a>
        </nav>
        <button disabled={busy} onClick={() => action(true)}>
          Sign out
        </button>
      </header>
      <main className="workspace">
        <div className="eyebrow">Owner workspace</div>
        <h1>System health</h1>
        <p>Service status refreshes every five seconds.</p>
        {error && <p role="alert">{error}</p>}
        {data ? (
          <>
            <section id="services" aria-label="Services">
              {Object.entries(data.status).map(([key, ok]) => (
                <div key={key}>
                  <span>{names[key as keyof typeof names]}</span>
                  <strong className={ok ? "ok" : "bad"}>
                    {ok ? "Ready" : "Unavailable"}
                  </strong>
                </div>
              ))}
            </section>
            <section id="runs">
              <div className="title">
                <h2>Worker checks</h2>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => action()}
                >
                  Run check
                </button>
              </div>
              <p>
                Send a local test job through the queue. No external services
                are called.
              </p>
              {data.runs.length ? (
                <ul>
                  {data.runs.map((run) => (
                    <li key={run.id}>
                      <code>{run.id.slice(0, 8)}</code>
                      <span>
                        {new Date(run.due_at).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}{" "}
                        IST
                      </span>
                      <span>Attempts: {run.epoch}</span>
                      <strong>{run.state}</strong>
                      {run.last_error && <span>{run.last_error}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty">No checks have run yet.</p>
              )}
            </section>
          </>
        ) : (
          <p role="status">Waiting for current service status…</p>
        )}
      </main>
    </>
  );
}
export default function Console({ signedIn }: { signedIn: boolean }) {
  return signedIn ? <Workspace /> : <SignIn />;
}
