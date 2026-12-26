import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import pg from "pg";
import { createServer } from "node:net";
export async function freePort() {
  const server = createServer();
  await new Promise<void>((resolve, reject) =>
    server.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const addr = server.address();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  if (!addr || typeof addr === "string") throw Error("No port");
  return addr.port;
}
const image = "postgres:17-alpine";
const secret = () => randomBytes(32).toString("hex");
function docker(args: string[], password?: string) {
  return execFileSync("docker", args, {
    encoding: "utf8",
    windowsHide: true,
    timeout: 60000,
    env: { ...process.env, POSTGRES_PASSWORD: password },
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}
// Only newly created, loopback-bound clusters. Never accept a caller's database URL.
export async function localDB(test: boolean) {
  const endpoint =
    process.env.DOCKER_HOST ||
    docker(["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"]);
  if (
    !/^(npipe:\/\/\/\/\.\/pipe\/|unix:\/\/\/)/.test(endpoint) ||
    process.env.DOCKER_CONTEXT
  )
    throw Error("Use a local Docker context with a named pipe or Unix socket");
  const name = test
    ? "beacon_test_" + randomUUID().replaceAll("-", "")
    : "beacon_dev";
  const database = test ? "beacon_test" : "beacon_dev";
  const admin = secret();
  const hostPort = await freePort();
  const id = docker(
    [
      "run",
      "-d",
      ...(test ? ["--rm"] : []),
      "--name",
      name,
      "-p",
      "127.0.0.1:" + hostPort + ":5432",
      "-e",
      "POSTGRES_PASSWORD",
      "-e",
      "POSTGRES_DB=" + database,
      image,
    ],
    admin,
  );
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error("Unexpected container id");
  const stop = () => docker(["stop", "-t", "5", id]);
  try {
    const port = docker(["port", id, "5432/tcp"]).match(
      /^127\.0\.0\.1:(\d+)$/,
    )?.[1];
    if (!port) throw Error("Expected loopback");
    const uri = (user: string, pw: string) =>
      "postgresql://" + user + ":" + pw + "@127.0.0.1:" + port + "/" + database;
    const migrator = secret(),
      web = secret(),
      worker = secret();
    const pool = new pg.Pool({
      connectionString: uri("postgres", admin),
      connectionTimeoutMillis: 1000,
    });
    try {
      for (let i = 0; ; i++) {
        try {
          await pool.query("select 1");
          break;
        } catch {
          if (i >= 90) throw Error("Database not ready");
          await wait(500);
        }
      }
      // Inputs below are freshly generated hex strings and fixed names.
      await pool.query(`create role beacon_migrate login password '${migrator}';
 create role beacon_web login password '${web}';
 create role beacon_worker login password '${worker}';
 revoke all on database ${database} from public;
 grant connect on database ${database} to beacon_web,beacon_worker;
 grant create,connect,temporary on database ${database} to beacon_migrate;
 revoke all on schema public from public;`);
    } finally {
      await pool.end();
    }
    return {
      id,
      stop,
      web: uri("beacon_web", web),
      worker: uri("beacon_worker", worker),
      migration: uri("beacon_migrate", migrator),
      restart: () => docker(["restart", "-t", "5", id]),
    };
  } catch (err) {
    stop();
    throw err;
  }
}
