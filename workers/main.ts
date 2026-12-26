import { workerConfig } from "../src/config.ts";
import { failure } from "../src/log.ts";
const config = workerConfig();
try {
  const { startWorker } = await import("./worker.ts");
  const stop = await startWorker(config.DATABASE_URL);
  let closing = false;
  function shutdown() {
    if (closing) return;
    closing = true;
    stop().catch((error) => {
      failure("worker.stop.failed", error);
      process.exitCode = 1;
    });
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch (error) {
  failure("worker.start.failed", error);
  process.exitCode = 1;
}
