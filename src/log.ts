export function log(
  event: string,
  fields: { run?: string; attempt?: number; ok?: boolean; code?: string } = {},
) {
  console.log(
    JSON.stringify({ time: new Date().toISOString(), event, ...fields }),
  );
}
// Only allow stable error codes. Driver messages may contain credentials or SQL.
export function failure(event: string, err: unknown) {
  const code =
    err instanceof Error &&
    "code" in err &&
    typeof err.code === "string" &&
    /^[A-Z0-9_]{3,28}$/.test(err.code)
      ? err.code
      : "UNKNOWN";
  log(event, { ok: false, code });
  return code;
}
