import { test, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { poolFor, transaction } from "../../src/db.ts";
import { health, queueName } from "../../src/schema.ts";
import { claim, commitEffect, dispatch, enqueue } from "../../src/jobs.ts";
import { fixture, launch, until, migrate } from "../support.ts";
import { PgBoss } from "pg-boss";
import { connection } from "../../src/config.ts";
import { startWorker } from "../../workers/worker.ts";

let f: Awaited<ReturnType<typeof fixture>>;
beforeAll(async () => {
  f = await fixture();
}, 120000);
afterAll(async () => {
  await f?.close();
}, 30000);
test("applies once, rejects drift, restricts roles and rolls back on failure", async () => {
  expect(f.first).toContain('"attempt":3');
  expect(f.second).toContain('"attempt":0');
  const p = f.admin;
  const original = (
    await p.query(
      "select checksum from beacon.migration where version='001_foundation.sql'",
    )
  ).rows[0].checksum;
  await p.query(
    "update beacon.migration set checksum='changed' where version='001_foundation.sql'",
  );
  try {
    expect((await health(p)).schema).toBe(false);
    expect(() => migrate(f.db.migration)).toThrow();
  } finally {
    await p.query(
      "update beacon.migration set checksum=$1 where version='001_foundation.sql'",
      [original],
    );
  }
  for (const url of [f.db.worker, f.db.web]) {
    const pool = poolFor(url);
    try {
      await expect(
        pool.query("create table beacon.bad(id int)"),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        pool.query("delete from beacon.migration"),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        pool.query(
          url === f.db.worker
            ? "select * from beacon.session"
            : "delete from pgboss.job",
        ),
      ).rejects.toMatchObject({ code: "42501" });
    } finally {
      await pool.end();
    }
  }
  await expect(
    transaction(p, async (c) => {
      await enqueue(c, randomUUID());
      throw Error("abort");
    }),
  ).rejects.toThrow("abort");
  expect((await p.query("select * from beacon.outbox")).rowCount).toBe(0);
}, 45000);
test("an early smoke delivery cannot claim a future job", async () => {
  const id = await transaction(f.admin, (client) =>
    enqueue(client, randomUUID()),
  );
  await f.admin.query(
    "update beacon.job_run set due_at=now()+interval '1 hour' where id=$1",
    [id],
  );
  expect(await claim(f.admin, id, randomUUID())).toBeNull();
  expect(
    (
      await f.admin.query(
        "select epoch,state from beacon.job_run where id=$1",
        [id],
      )
    ).rows[0],
  ).toEqual({ epoch: 0, state: "pending" });
});
test("fences stale attempts, recovers lost lease and shuts down cleanly", async () => {
  const p = f.admin,
    owner = randomUUID();
  const id = await transaction(p, (c) => enqueue(c, randomUUID()));
  const epoch = await claim(p, id, owner);
  expect(epoch).toBe(1);
  await p.query(
    "update beacon.job_run set lease_until=now()-interval '1 second' where id=$1",
    [id],
  );
  expect(await commitEffect(p, id, owner, 1)).toBe(false);
  const stop = await startWorker(f.db.worker);
  try {
    await until(
      async () =>
        !!(
          await p.query(
            "select id from beacon.job_run where state='complete' and id=$1",
            [id],
          )
        ).rowCount,
    );
    expect(
      (
        await p.query(
          "select result from beacon.job_attempt where run_id=$1 order by ordinal",
          [id],
        )
      ).rows.map((r) => r.result),
    ).toEqual(["expired", "complete"]);
    expect((await health(p)).worker).toBe(true);
  } finally {
    await stop();
  }
  expect((await health(p)).worker).toBe(false);
}, 45000);
test("stops recovery after the third expired claim", async () => {
  const p = f.admin;
  const id = await transaction(p, (c) => enqueue(c, randomUUID()));
  const boss = new PgBoss({
    ...connection(f.db.worker),
    migrate: false,
    supervise: false,
    schedule: false,
  });
  await boss.start();
  try {
    for (const n of [1, 2, 3]) {
      expect(await claim(p, id, randomUUID())).toBe(n);
      await p.query(
        "update beacon.job_run set lease_until=now()-interval '1 second' where id=$1",
        [id],
      );
      await dispatch(p, boss);
    }
    expect(await claim(p, id, randomUUID())).toBeNull();
    expect(
      (await p.query("select state from beacon.job_run where id=$1", [id]))
        .rows[0].state,
    ).toBe("failed");
    expect(
      (await p.query("select * from beacon.smoke_effect where run_id=$1", [id]))
        .rowCount,
    ).toBe(0);
  } finally {
    await boss.stop();
  }
}, 30000);
test("survives duplicate delivery, process death after commit, and database restart", async () => {
  const p = f.admin;
  const key = randomUUID();
  const [id, repeated] = await Promise.all(
    [1, 2].map(() => transaction(p, (c) => enqueue(c, key))),
  );
  expect(id).toEqual(repeated);
  const first = launch(["tests/hold-worker.ts"], f.worker);
  try {
    await until(async () =>
      first.output().includes("awaiting-test-termination"),
    );
  } finally {
    await first.kill();
  }
  const boss = new PgBoss({
    ...connection(f.db.worker),
    migrate: false,
    supervise: false,
    schedule: false,
  });
  await boss.start();
  try {
    await boss.send(queueName, { id });
  } finally {
    await boss.stop();
  }
  const second = launch(["workers/main.ts"], f.worker);
  try {
    await until(async () =>
      second
        .output()
        .split("\n")
        .some((line) => line.includes("smoke.duplicate") && line.includes(id)),
    );
    if (second.output().includes(f.db.worker))
      throw Error("Sensitive worker output");
  } finally {
    await second.kill();
  }
  await p.query("update beacon.worker set beat=now()-interval '91 seconds'");
  expect((await health(p)).worker).toBe(false);
  await p.query("update pgboss.queue set paused_on=now()");
  expect((await health(p)).queue).toBe(false);
  await p.query("update pgboss.queue set paused_on=null");
  f.db.restart();
  await until(async () => (await health(p)).database);
  expect(
    (await p.query("select * from beacon.smoke_effect where run_id=$1", [id]))
      .rowCount,
  ).toBe(1);
  expect(
    (await p.query("select * from beacon.job_attempt where run_id=$1", [id]))
      .rowCount,
  ).toBe(1);
}, 100000);
