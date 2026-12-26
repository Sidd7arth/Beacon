import { z } from "zod";
import {
  nativeId,
  SourceError,
  scopePattern,
  type Connector,
} from "./contract.ts";
import { requestStackExchange } from "./transport.ts";

const origin = "https://api.stackexchange.com";
const responseSchema = z.object({
  items: z
    .array(
      z.object({
        question_id: z.int().positive(),
        creation_date: z.int().positive(),
        last_edit_date: z.int().positive().optional(),
      }),
    )
    .max(30),
  has_more: z.boolean(),
  quota_remaining: z.int().nonnegative().max(2147483647),
  backoff: z.int().nonnegative().max(2147483647).optional(),
});
const errorSchema = z.object({
  error_id: z.int(),
  backoff: z.int().nonnegative().max(2147483647).optional(),
});
const maxBytes = 1024 * 1024;

async function readJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new SourceError("invalid_response");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes += chunk.value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new SourceError("invalid_response");
    }
    chunks.push(chunk.value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new SourceError("invalid_response");
  }
}

export function stackExchange(
  fetcher?: typeof fetch,
  clock = Date.now,
): Connector {
  async function read(
    path: string,
    query: Record<string, string>,
    signal: AbortSignal,
  ) {
    const url = new URL(path, origin);
    url.search = new URLSearchParams({
      site: "stackoverflow",
      pagesize: "30",
      ...query,
    }).toString();
    const response = await (fetcher ?? requestStackExchange)(url, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      headers: {
        accept: "application/json",
        "user-agent": "Beacon/0.1 (private research; Stack Exchange API)",
      },
    });
    const now = clock();
    const retry = response.headers.get("retry-after");
    const retryAt =
      retry && /^\d+$/.test(retry)
        ? now + Number(retry) * 1000
        : retry
          ? Date.parse(retry)
          : 0;
    const resumeAt = Number.isFinite(new Date(retryAt).valueOf())
      ? retryAt
      : now + 3600000;
    // Method errors use HTTP 400 even for permission and quota failures.
    if (response.status === 400) {
      const result = errorSchema.safeParse(await readJson(response));
      if (!result.success) throw new SourceError("invalid_response");
      const { error_id, backoff } = result.data;
      if ([401, 402, 403, 405, 406].includes(error_id))
        throw new SourceError("permission_required");
      if (error_id === 502 || error_id === 503 || backoff || resumeAt > now)
        throw new SourceError(
          "rate_limited",
          Math.max(now + (backoff ?? 0) * 1000, resumeAt),
        );
      if (error_id === 400 && Number(query.page) > 1)
        throw new SourceError("cursor_expired");
      throw new SourceError("upstream_error");
    }
    if (!response.ok) {
      await response.body?.cancel();
      if (
        response.status === 429 ||
        (response.status === 503 && resumeAt > now)
      )
        throw new SourceError(
          "rate_limited",
          Math.max(now + 3600000, resumeAt || 0),
        );
      if (response.status === 401 || response.status === 403)
        throw new SourceError("permission_required");
      if (response.status === 404 || response.status === 410)
        throw new SourceError("inaccessible");
      throw new SourceError("upstream_error");
    }
    if (
      response.status !== 200 ||
      !/^application\/json(?:\s*;|$)/i.test(
        response.headers.get("content-type") ?? "",
      )
    ) {
      await response.body?.cancel();
      throw new SourceError("invalid_response");
    }
    const parsed = responseSchema.safeParse(await readJson(response));
    if (!parsed.success) throw new SourceError("invalid_response");
    const { items, has_more, quota_remaining, backoff } = parsed.data;
    const hold =
      quota_remaining === 0
        ? Date.UTC(
            new Date(now).getUTCFullYear(),
            new Date(now).getUTCMonth(),
            new Date(now).getUTCDate() + 1,
          )
        : 0;
    return {
      items,
      more: has_more,
      remaining: quota_remaining,
      resumeAt:
        Math.max(
          hold,
          backoff ? now + backoff * 1000 : 0,
          resumeAt > now ? resumeAt : 0,
        ) || undefined,
    };
  }
  return {
    kind: fetcher ? "fixture" : "live",
    namespace: fetcher ? "fixture_stackoverflow" : "stackoverflow",
    async fetchPage({ scope, from, through, page, signal, remainingRequests }) {
      if (!Number.isSafeInteger(remainingRequests) || remainingRequests < 1)
        throw new SourceError("rate_limited");
      if (
        !scopePattern.test(scope) ||
        !Number.isSafeInteger(from) ||
        from < 0 ||
        !Number.isSafeInteger(through) ||
        through < from ||
        !Number.isInteger(page) ||
        page < 1 ||
        page > 25
      )
        throw new SourceError("cursor_expired");
      const result = await read(
        "/2.3/questions",
        {
          tagged: scope,
          sort: "activity",
          order: "asc",
          min: String(from),
          max: String(through),
          page: String(page),
        },
        signal,
      );
      return {
        ...result,
        items: result.items.map((q) => ({
          id: String(q.question_id),
          url: "https://stackoverflow.com/questions/" + q.question_id,
          created: q.creation_date,
          updated: q.last_edit_date ?? q.creation_date,
        })),
      };
    },
    async recheck(ids, signal) {
      const checked = z.array(nativeId).min(1).max(30).parse(ids);
      const { items, more, remaining, resumeAt } = await read(
        "/2.3/questions/" + checked.join(";"),
        {},
        signal,
      );
      if (
        more ||
        new Set(items.map((item) => item.question_id)).size !== items.length ||
        items.some((item) => !ids.includes(String(item.question_id)))
      )
        throw new SourceError("invalid_response");
      return {
        present: items.map((item) => String(item.question_id)),
        remaining,
        resumeAt,
      };
    },
  };
}
