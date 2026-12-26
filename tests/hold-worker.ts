import { startWorker } from "../workers/worker.ts";
import { workerConfig } from "../src/config.ts";
import { isolated } from "./support.ts";
// Crash test harness only. Keep the pg-boss callback open after the durable effect.
await startWorker(isolated(workerConfig().DATABASE_URL), async () => {
  console.log("awaiting-test-termination");
  await new Promise<void>(() => {});
});
