import { z } from "zod";
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
const database = z
  .string()
  .url()
  .refine((value) => {
    const url = URL.parse(value);
    return (
      url &&
      ["postgres:", "postgresql:"].includes(url.protocol) &&
      url.username &&
      url.password &&
      /^\/[\w-]+$/.test(url.pathname) &&
      !url.search &&
      !url.hash
    );
  });
const roleUrl = (role: string) =>
  database.refine((value) => URL.parse(value)?.username === role);
const shared = z.object({
  DATABASE_URL: roleUrl("beacon_worker"),
  APP_TIMEZONE: z.literal("Asia/Kolkata"),
  APP_URL: z
    .string()
    .url()
    .refine((value) => {
      const u = URL.parse(value);
      return (
        u &&
        value === u.origin &&
        (u.protocol === "https:" ||
          (u.protocol === "http:" && loopback.has(u.hostname)))
      );
    }),
});
const web = shared.extend({
  BEACON_PORT: z
    .string()
    .regex(/^[1-9]\d{0,4}$/)
    .refine((value) => Number(value) <= 65535)
    .optional(),
  DATABASE_URL: roleUrl("beacon_web"),
  OWNER_VERIFIER_B64: z
    .string()
    .base64()
    .max(512)
    .transform((s) => Buffer.from(s, "base64").toString())
    .refine((s) =>
      /^\$argon2id\$v=19\$m=65536,t=3,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/.test(
        s,
      ),
    ),
});
const migration = z.object({
  MIGRATION_DATABASE_URL: roleUrl("beacon_migrate"),
});
function parse<T>(
  schema: z.ZodType<T>,
  env: Record<string, string | undefined>,
) {
  const result = schema.safeParse(env);
  if (!result.success)
    throw Error(
      "Invalid configuration: " +
        [...new Set(result.error.issues.map((i) => i.path.join(".")))].join(
          ", ",
        ),
    );
  return result.data;
}
export function webConfig(
  env: Record<string, string | undefined> = process.env,
) {
  return parse(web, env);
}
export function workerConfig(
  env: Record<string, string | undefined> = process.env,
) {
  return parse(shared, env);
}
export function migrationConfig(
  env: Record<string, string | undefined> = process.env,
) {
  return parse(migration, env);
}
export function connection(url: string) {
  const u = new URL(url);
  return {
    connectionString: url,
    ssl: loopback.has(u.hostname) ? false : { rejectUnauthorized: true },
    connectionTimeoutMillis: 2500,
    max: 5,
  };
}
