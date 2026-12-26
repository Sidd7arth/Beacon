import { z } from "zod";
import { workerConfig } from "../src/config.ts";
import { poolFor } from "../src/db.ts";
import { transaction } from "../src/db.ts";
import { checkAccess } from "../src/sources/contract.ts";
import { liveConnectors, lockScope } from "../src/sources/store.ts";

const args = z
  .tuple([z.literal("--source"), z.literal("stack_exchange")])
  .safeParse(process.argv.slice(2));
if (!args.success) {
  console.error("Expected --source stack_exchange");
  process.exit(2);
}
const [, source] = args.data;
const pool = poolFor(workerConfig().DATABASE_URL);
try {
  const result = await transaction(pool, async (client) => {
    const state = await lockScope(client, source);
    const access = checkAccess(
      source,
      state,
      new Date(),
      source in liveConnectors,
    );
    const blocked = access.reasons.filter(
      (reason) => reason !== "rate_limited",
    );
    if (blocked.length) return { source, state: "blocked", reasons: blocked };
    const check = await client.query(
      `select count(*)::int as revisions,count(distinct item_id)::int as items
    from beacon.usable_source_evidence where source_id=$1 and live and namespace=$2`,
      [source, liveConnectors[source].namespace],
    );
    return {
      source,
      state:
        state.verified &&
        state.revision === state.window_policy &&
        check.rows[0].items
          ? "live_collection_observed"
          : "live_proof_missing",
      lastSuccess: state.last_success,
      policyRevision: state.revision,
      completedThrough: state.completed_through,
      cursorPage: state.cursor,
      quotaRemaining: state.quota_remaining,
      holdUntil: state.hold_until,
      checkpointRevision: state.checkpoint_revision,
      ...check.rows[0],
    };
  });
  console.log(JSON.stringify(result));
  if (result.state !== "live_collection_observed") process.exitCode = 1;
} catch {
  console.error("Could not verify source against local run state");
  process.exitCode = 1;
} finally {
  await pool.end();
}
