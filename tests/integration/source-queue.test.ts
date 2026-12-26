import { expect, test, vi } from "vitest";
import { PgBoss } from "pg-boss";
import { fixture, until } from "../support.ts";
import { connection } from "../../src/config.ts";
import { poolFor } from "../../src/db.ts";
import { discoveryQueue } from "../../src/sources/store.ts";
import { schedule, sendDiscovery } from "../../src/sources/schedule.ts";
import { ingest } from "../../src/sources/ingest.ts";
import type { Connector } from "../../src/sources/contract.ts";

test("a real pg-boss discovery delivery respects the per-source request budget", async () => {
  const f = await fixture();
  const worker = poolFor(f.db.worker);
  const boss = new PgBoss({
    ...connection(f.db.worker),
    migrate: false,
    schedule: false,
  });
  try {
    await f.admin.query(`insert into beacon.source_policy values
  ('stack_exchange',1,'fixture queue',now()-interval '1 hour',now()+interval '1 hour','postgresql',true,true,true,500,1,null)`);
    const connector: Connector = {
      kind: "fixture",
      namespace: "fixture",
      fetchPage: vi.fn(async () => ({ items: [], more: true })),
      recheck: vi.fn(async () => ({ present: [] })),
    };
    const connectors = { stack_exchange: connector };
    await boss.start();
    const due = new Date(Math.floor((Date.now() + 1800) / 1000) * 1000 + 10);
    await f.admin.query(
      "update beacon.source set next_due=$1 where id='stack_exchange'",
      [due],
    );
    await schedule(worker, connectors, sendDiscovery(boss), new Date(+due - 1));
    const planned = await f.admin.query(
      "select id,due_at from beacon.source_run where source_id='stack_exchange'",
    );
    expect(planned.rows[0].due_at).toEqual(due);
    await ingest(
      worker,
      planned.rows[0].id,
      connectors,
      new AbortController().signal,
      () => new Date(+due - 1),
    );
    expect(connector.fetchPage).not.toHaveBeenCalled();
    await boss.work<{ id: string }>(
      discoveryQueue,
      { pollingIntervalSeconds: 1 },
      async ([job]) => {
        await ingest(
          worker,
          job.data.id,
          connectors,
          new AbortController().signal,
        );
      },
    );
    await until(
      async () =>
        !!(
          await f.admin.query(
            "select 1 from beacon.source_run where source_id='stack_exchange' and state='rate_limited'",
          )
        ).rowCount,
    );
    expect(connector.fetchPage).toHaveBeenCalledTimes(1);
    expect(
      (
        await f.admin.query(
          "select requested,pages,reason from beacon.source_run where source_id='stack_exchange'",
        )
      ).rows[0],
    ).toEqual({ requested: 1, pages: 1, reason: "local_quota" });
    expect(
      (
        await f.admin.query(
          "select cursor,completed_through from beacon.source where id='stack_exchange'",
        )
      ).rows[0],
    ).toEqual({ cursor: 2, completed_through: null });
  } finally {
    await boss.stop();
    await worker.end();
    await f.close();
  }
}, 90000);
