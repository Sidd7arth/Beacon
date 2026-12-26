import { webConfig } from "../src/config.ts";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
// next dev forwards execArgv to its child via NODE_OPTIONS, which disallows --env-file.
if (existsSync(".local/web.env")) process.loadEnvFile(".local/web.env");
const config = webConfig();
const url = new URL(config.APP_URL);
const mode = process.argv[2];
if (mode !== "dev" && mode !== "start") throw Error("Expected dev or start");
const cli = createRequire(import.meta.url).resolve("next/dist/bin/next");
process.argv = [
  process.execPath,
  cli,
  mode,
  "--hostname",
  "127.0.0.1",
  "--port",
  config.BEACON_PORT || url.port || "3000",
  ...(mode === "dev" ? ["--webpack"] : []),
];
await import(pathToFileURL(cli).href);
