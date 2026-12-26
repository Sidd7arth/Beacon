import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type pg from "pg";
import { fixture } from "../support.ts";
import { poolFor } from "../../src/db.ts";
import {
  SourceError,
  type Connector,
  type SourceId,
} from "../../src/sources/contract.ts";
import { recover, schedule } from "../../src/sources/schedule.ts";
import { ingest } from "../../src/sources/ingest.ts";
import {
  hour,
  sweep,
  status,
  type Connectors,
} from "../../src/sources/store.ts";
import { localDB } from "../../scripts/local-db.ts";
import { migrate } from "../support.ts";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { stackExchange } from "../../src/sources/stack-exchange.ts";

let f: Awaited<ReturnType<typeof fixture>>;
let worker: pg.Pool;
beforeAll(async () => {
  f = await fixture();
  worker = poolFor(f.db.worker);
}, 120000);
afterAll(async () => {
  await worker?.end();
  await f?.close();
}, 30000);

// Keep the controlled sequence within the real grant interval observed by
// the diagnostic process and the SQL view, regardless of the test date.
const start = new Date().setUTCHours(4, 30, 0, 0) - 24 * hour;
let now = new Date(start);
const clock = () => now;
const signal = new AbortController().signal;
const transient = (id: string, updated = 100) => ({
  id,
  url: "https://stackoverflow.com/questions/" + id,
  created: 50,
  updated,
});
function mock(overrides: Partial<Connector> = {}): Connector {
  return {
    kind: "fixture",
    namespace: "fixture",
    fetchPage: vi.fn(async () => ({ items: [], more: false })),
    recheck: vi.fn(async (ids) => ({ present: ids })),
    ...overrides,
  };
}
async function grant(
  source: SourceId,
  revision = 1,
  expires = start + 100 * hour,
  daily = 100,
) {
  await f.admin.query(
    `insert into beacon.source_policy values($1,$2,'fixture-only',$3,$4,'postgresql',true,true,true,172800,$5,null)`,
    [source, revision, new Date(start - hour), new Date(expires), daily],
  );
}
async function tick(connectors: Connectors) {
  const queued = new Set<string>();
  const send = async (_client: pg.PoolClient, id: string) => {
    queued.add(id);
  };
  await Promise.all([
    schedule(worker, connectors, send, now),
    schedule(worker, connectors, send, now),
  ]);
  await Promise.all(
    [...queued].map((id) => ingest(worker, id, connectors, signal, clock)),
  );
  return queued;
}
async function last(source: SourceId) {
  return (
    await f.admin.query(
      "select * from beacon.source_run where source_id=$1 order by slot desc limit 1",
      [source],
    )
  ).rows[0];
}

test("fixture hourly slots isolate 429, daily cadence, permissions and duplicate dispatch", async () => {
  const normal = mock({
    fetchPage: vi.fn(async () => ({ items: [transient("1")], more: false })),
  });
  const daily = mock();
  const throttled = mock({
    fetchPage: vi.fn(async () => {
      throw new SourceError("rate_limited", start + 3 * hour);
    }),
  });
  const expired = mock(),
    disabled = mock(),
    unapproved = mock();
  const connectors = {
    hacker_news: normal,
    product_hunt: daily,
    github: throttled,
    reddit: expired,
    x: disabled,
    yc_rfs: unapproved,
  };
  await Promise.all([
    grant("hacker_news"),
    grant("product_hunt"),
    grant("github"),
    grant("reddit", 1, start),
    grant("x"),
    grant("stack_exchange"),
  ]);
  await f.admin.query("update beacon.source set enabled=false where id='x'");
  expect((await tick(connectors)).size).toBe(3);
  expect((await tick(connectors)).size).toBe(0);
  expect((await last("stack_exchange")).reason).toBe("not_configured");
  expect((await last("reddit")).reason).toBe("permission_required");
  expect((await last("x")).reason).toBe("disabled");
  expect((await last("hacker_news")).state).toBe("fixture_ok");
  now = new Date(start + hour);
  await tick(connectors);
  expect((await last("github")).reason).toBe("rate_limited");
  expect((await last("product_hunt")).reason).toBe("cadence");
  expect(normal.fetchPage).toHaveBeenCalledTimes(2);
  expect(daily.fetchPage).toHaveBeenCalledTimes(1);
  expect(throttled.fetchPage).toHaveBeenCalledTimes(1);
  for (const blocked of [expired, disabled, unapproved])
    expect(blocked.fetchPage).not.toHaveBeenCalled();
  expect(
    (
      await f.admin.query(
        "select verified from beacon.source where id='hacker_news'",
      )
    ).rows[0].verified,
  ).toBe(false);
}, 30000);

test("fixture pages commit atomically, then recover a stopped worker and deduplicate overlap and edits", async () => {
  now = new Date(start + 2 * hour);
  const stop = new AbortController();
  const fetchPage = vi
    .fn<Connector["fetchPage"]>()
    .mockResolvedValueOnce({
      items: [transient("3"), transient("4")],
      more: true,
    })
    .mockImplementationOnce(async () => {
      stop.abort();
      return { items: [transient("5")], more: false };
    })
    .mockResolvedValueOnce({
      items: [transient("3"), transient("4", 101), transient("5")],
      more: false,
    });
  const connectors = { stack_exchange: mock({ fetchPage }) };
  const jobs: string[] = [];
  await schedule(
    worker,
    connectors,
    async (_c, id) => {
      jobs.push(id);
    },
    now,
  );
  expect(jobs).toHaveLength(1);
  await ingest(worker, jobs[0], connectors, stop.signal, clock);
  expect((await last("stack_exchange")).pages).toBe(1);
  const before = (
    await f.admin.query(
      "select cursor,completed_through from beacon.source where id='stack_exchange'",
    )
  ).rows[0];
  expect(before).toEqual({ cursor: 2, completed_through: null });
  now = new Date(+now + 91000);
  const repeated: string[] = [];
  await recover(
    worker,
    async (_c, id) => {
      repeated.push(id);
    },
    now,
  );
  expect(repeated).toEqual(jobs);
  await ingest(worker, jobs[0], connectors, signal, clock);
  await ingest(worker, jobs[0], connectors, signal, clock);
  expect(fetchPage.mock.calls.map(([input]) => input.page)).toEqual([1, 2, 2]);
  expect(
    new Set(fetchPage.mock.calls.map(([input]) => input.through)).size,
  ).toBe(1);
  expect(await last("stack_exchange")).toMatchObject({
    state: "fixture_ok",
    pages: 2,
    epoch: 2,
    revisions: 4,
  });
  expect(
    (
      await f.admin.query(
        "select count(*)::int as n from beacon.source_item where source_id='stack_exchange'",
      )
    ).rows[0].n,
  ).toBe(3);
  expect(
    (
      await f.admin.query(
        "select completed_through from beacon.source where id='stack_exchange'",
      )
    ).rows[0].completed_through,
  ).toBe(String(Math.floor((start + 2 * hour) / 1000)));
}, 30000);

test("fixture withdrawal removes revisions and events, expiry blocks reuse, and failed pages record gaps", async () => {
  now = new Date(start + 4 * hour);
  const connector = mock({
    recheck: vi.fn(async () => ({ present: ["3", "5"] })),
    fetchPage: vi.fn(async () => {
      throw new SourceError("inaccessible");
    }),
  });
  await tick({ stack_exchange: connector });
  expect(await last("stack_exchange")).toMatchObject({
    state: "degraded",
    reason: "inaccessible",
    removed: 1,
  });
  expect(
    (
      await f.admin.query(
        "select count(*)::int as n from beacon.source_item where source_id='stack_exchange' and native_id='4'",
      )
    ).rows[0].n,
  ).toBe(0);
  expect(
    (
      await f.admin.query(
        "select gaps from beacon.source where id='stack_exchange'",
      )
    ).rows[0].gaps,
  ).toBe(1);
  await f.admin.query(
    "update beacon.source_policy set revoked_at=$1 where source_id='stack_exchange'",
    [now],
  );
  expect(
    (
      await f.admin.query(
        "select * from beacon.usable_source_evidence where source_id='stack_exchange'",
      )
    ).rowCount,
  ).toBe(0);
  await sweep(worker, "stack_exchange", now);
  expect(
    (
      await f.admin.query(
        "select * from beacon.source_item where source_id='stack_exchange'",
      )
    ).rowCount,
  ).toBe(0);
  expect(
    (
      await f.admin.query(
        "select kind from beacon.source_event where source_id='stack_exchange'",
      )
    ).rows.map((r) => r.kind),
  ).toEqual(["withdrawal", "withdrawal", "withdrawal"]);
  now = new Date(start + 5 * hour);
  await tick({ stack_exchange: connector });
  expect((await last("stack_exchange")).reason).toBe("permission_required");
  expect(connector.fetchPage).toHaveBeenCalledTimes(1);
}, 30000);

test("cursor replay is bounded and an outage coalesces missed slots", async () => {
  const before = +now;
  now = new Date(before + 4 * hour);
  const connector = mock({
    fetchPage: vi.fn(async () => {
      throw new SourceError("cursor_expired");
    }),
  });
  await grant("stack_exchange", 2);
  await tick({ stack_exchange: connector });
  expect((await last("stack_exchange")).reason).toBe("cursor_replay");
  expect(
    (
      await f.admin.query(
        "select coalesced_hours from beacon.discovery_slot order by slot desc limit 1",
      )
    ).rows[0].coalesced_hours,
  ).toBe(3);
  now = new Date(+now + hour);
  await tick({ stack_exchange: connector });
  expect((await last("stack_exchange")).reason).toBe("cursor_attention");
  now = new Date(+now + hour);
  await tick({ stack_exchange: connector });
  expect(await last("stack_exchange")).toMatchObject({
    state: "skipped",
    reason: "cursor_attention",
  });
  expect(connector.fetchPage).toHaveBeenCalledTimes(2);
}, 30000);

test("revocation while a fixture request is in flight prevents persistence", async () => {
  now = new Date(+now + hour);
  await grant("stack_exchange", 3);
  const connector = mock({
    fetchPage: vi.fn(async () => {
      await f.admin.query(
        "update beacon.source_policy set revoked_at=$1 where source_id='stack_exchange' and revision=3",
        [now],
      );
      return { items: [transient("13")], more: false };
    }),
  });
  await tick({ stack_exchange: connector });
  expect(await last("stack_exchange")).toMatchObject({
    state: "permission_required",
    reason: "access_changed",
    pages: 0,
  });
  expect(
    (
      await f.admin.query(
        "select * from beacon.source_item where source_id='stack_exchange'",
      )
    ).rowCount,
  ).toBe(0);
}, 30000);

test("only the operator can record a documented revision and a revocation is permanent", async () => {
  await expect(
    worker.query("update beacon.source set enabled=true where id='x'"),
  ).rejects.toMatchObject({ code: "42501" });
  await expect(
    worker.query("update beacon.source_policy set revoked_at=null"),
  ).rejects.toMatchObject({ code: "42501" });
  await expect(
    f.admin.query(
      "insert into beacon.source_policy values ('stack_exchange',4,'  ',now(),now()+interval '2 hours','db',true,true,true,100,1,null)",
    ),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    f.admin.query(
      "update beacon.source_policy set revoked_at=null where source_id='stack_exchange' and revision=3",
    ),
  ).rejects.toThrow(/new source policy/);
  await expect(
    f.admin.query(
      "delete from beacon.source_policy where source_id='stack_exchange' and revision=3",
    ),
  ).rejects.toThrow(/new source policy/);
  expect(
    (
      await f.admin.query(
        "select outcome from beacon.audit_event where action='source.revoked' and outcome='stack_exchange/3'",
      )
    ).rows,
  ).toHaveLength(1);
});

test("a mid-hour provider reset delays delivery, expiry prevents reuse, and a new policy starts clean", async () => {
  now = new Date(start + 14 * hour);
  const hold = new Date(+now + 600000);
  await grant("stack_exchange", 4, +hold + 1800000);
  await f.admin.query(
    "update beacon.source set hold_until=$1 where id='stack_exchange'",
    [hold],
  );
  const fetchPage = vi.fn<Connector["fetchPage"]>(async () => ({
    items: [transient("24")],
    more: false,
    remaining: 8,
  }));
  const connectors = { stack_exchange: mock({ fetchPage }) };
  const queued = await tick(connectors);
  expect(queued.size).toBe(1);
  expect(fetchPage).not.toHaveBeenCalled();
  const run = await last("stack_exchange");
  expect(run.due_at).toEqual(hold);
  now = hold;
  await ingest(worker, run.id, connectors, signal, clock);
  expect(fetchPage).toHaveBeenCalledOnce();
  expect(fetchPage.mock.calls[0][0].remainingRequests).toBe(20);
  const web = poolFor(f.db.web);
  try {
    const health = async () =>
      (await status(web, now)).find((s) => s.id === "stack_exchange");
    now = new Date(+hold + 120000);
    expect(await health()).toMatchObject({
      state: "fixture_ok",
      verified: false,
      cursorAgeSeconds: 120,
      quotaRemaining: 8,
      policyRevision: 4,
    });
    expect(
      (
        await f.admin.query(
          "select live from beacon.source_evidence e join beacon.source_item i on i.id=e.item_id where i.source_id='stack_exchange'",
        )
      ).rows,
    ).toEqual([{ live: false }]);
    now = new Date(+hold + 1800000);
    await sweep(worker, "stack_exchange", now);
    expect((await health())?.state).toBe("permission_required");
    expect(
      (
        await f.admin.query(
          "select id from beacon.source_item where source_id='stack_exchange'",
        )
      ).rowCount,
    ).toBe(0);
    await grant("stack_exchange", 5);
    expect(await health()).toMatchObject({
      state: "not_verified",
      policyRevision: 5,
      lastSuccess: null,
      cursorAgeSeconds: null,
      completedThrough: null,
      quotaRemaining: null,
    });
  } finally {
    await web.end();
  }
}, 30000);

test("page exhaustion and expired deliveries are visible without advancing the checkpoint", async () => {
  now = new Date(start + 16 * hour);
  const connector = mock({
    fetchPage: vi.fn(async () => ({ items: [], more: true })),
  });
  await tick({ stack_exchange: connector });
  expect(await last("stack_exchange")).toMatchObject({
    state: "degraded",
    reason: "page_budget",
    requested: 20,
    pages: 20,
  });
  now = new Date(+now + hour);
  const send = vi.fn(async () => {});
  await schedule(worker, { stack_exchange: connector }, send, now);
  now = new Date(+now + 16 * 60000);
  await recover(worker, send, now);
  expect(send).toHaveBeenCalledOnce();
  expect(await last("stack_exchange")).toMatchObject({
    state: "error",
    reason: "deadline_or_retry_limit",
    requested: 0,
  });
  const source = (
    await f.admin.query(
      "select last_state,cursor,completed_through from beacon.source where id='stack_exchange'",
    )
  ).rows[0];
  expect(source).toEqual({
    last_state: "error",
    cursor: 21,
    completed_through: null,
  });
}, 30000);

test("a checkpoint write failure rolls back the entire page and replay never counts as live", async () => {
  now = new Date(start + 18 * hour);
  await grant("stack_exchange", 6);
  const fetcher = vi.fn<typeof fetch>(async () =>
    Response.json({
      items: [{ question_id: 501, creation_date: 100, last_edit_date: 150 }],
      has_more: false,
      quota_remaining: 42,
    }),
  );
  const connectors = { stack_exchange: stackExchange(fetcher, () => +now) };
  const queued: string[] = [];
  const send = async (_client: pg.PoolClient, id: string) => {
    queued.push(id);
  };
  await schedule(worker, connectors, send, now);
  expect(queued).toHaveLength(1);
  const count = async (table: "source_item" | "source_event") =>
    (
      await f.admin.query(
        "select count(*)::int as n from beacon." +
          table +
          " where source_id='stack_exchange'",
      )
    ).rows[0].n;
  const events = await count("source_event");
  await f.admin
    .query(`create function beacon.stop_checkpoint() returns trigger language plpgsql as $$
 begin raise exception 'fixture checkpoint interruption'; end $$;
 create trigger stop_checkpoint before update of checkpoint_revision on beacon.source
 for each row execute function beacon.stop_checkpoint()`);
  try {
    await expect(
      ingest(worker, queued[0], connectors, signal, clock),
    ).rejects.toThrow("fixture checkpoint interruption");
    expect(await count("source_item")).toBe(0);
    expect(await count("source_event")).toBe(events);
    expect(await last("stack_exchange")).toMatchObject({
      pages: 0,
      requested: 1,
      seen: 0,
      revisions: 0,
    });
  } finally {
    await f.admin.query(
      "drop trigger stop_checkpoint on beacon.source; drop function beacon.stop_checkpoint()",
    );
  }
  now = new Date(+now + 91000);
  await recover(worker, send, now);
  expect(queued).toEqual([queued[0], queued[0]]);
  await ingest(worker, queued[1], connectors, signal, clock);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(String(fetcher.mock.calls[0][0])).toEqual(
    String(fetcher.mock.calls[1][0]),
  );
  expect(await count("source_item")).toBe(1);
  expect(await count("source_event")).toBe(events + 1);
  expect(await last("stack_exchange")).toMatchObject({
    pages: 1,
    requested: 2,
    epoch: 2,
    revisions: 1,
    state: "fixture_ok",
    transport: "fixture",
  });
  const diagnostic = () =>
    spawnSync(
      process.execPath,
      ["scripts/check-live-source.ts", "--source", "stack_exchange"],
      {
        env: { ...process.env, ...f.worker },
        encoding: "utf8",
        timeout: 15000,
      },
    );
  const fixtureResult = diagnostic();
  expect(fixtureResult.status).toBe(1);
  expect(JSON.parse(fixtureResult.stdout)).toMatchObject({
    state: "live_proof_missing",
    items: 0,
    revisions: 0,
  });
  await f.admin.query(
    "update beacon.source_policy set revoked_at=now() where source_id='stack_exchange' and revision=6",
  );
  const blocked = diagnostic();
  expect(blocked.status).toBe(1);
  expect(JSON.parse(blocked.stdout)).toMatchObject({
    state: "blocked",
    reasons: ["permission_required"],
  });
}, 45000);

test("R2 migration upgrades a Roadmap 1 database without losing existing records", async () => {
  const database = await localDB(true);
  const pool = poolFor(database.migration);
  try {
    const source = readFileSync(
      "db/migrations/001_foundation.sql",
      "utf8",
    ).replaceAll("\r\n", "\n");
    await pool.query(
      "create schema beacon; create table beacon.migration(version text primary key,checksum text not null,applied_at timestamptz not null default now())",
    );
    await pool.query(source);
    await pool.query(
      "insert into beacon.migration(version,checksum) values ('001_foundation.sql',$1)",
      [createHash("sha256").update(source).digest("hex")],
    );
    await pool.query(
      "insert into beacon.audit_event(actor,action,outcome) values ('fixture','prior-stage','ok')",
    );
    expect(migrate(database.migration)).toContain('"attempt":2');
    expect(migrate(database.migration)).toContain('"attempt":0');
    expect(
      (
        await pool.query(
          "select * from beacon.audit_event where action='prior-stage'",
        )
      ).rowCount,
    ).toBe(1);
    expect((await pool.query("select * from beacon.source")).rowCount).toBe(7);
  } finally {
    await pool.end();
    database.stop();
  }
}, 90000);
