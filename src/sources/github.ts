import { z } from "zod";
import {
  githubScope,
  nativeId,
  SourceError,
  type Connector,
} from "./contract.ts";
import { readJson, requestGitHub } from "./transport.ts";

const endpoint = "https://api.github.com/repos/" + githubScope + "/issues";
const pageSize = 10;
const timestamp = z.iso
  .datetime()
  .transform((value) => Math.floor(Date.parse(value) / 1000));
const issue = z.object({
  number: z.int().positive(),
  created_at: timestamp,
  updated_at: timestamp,
  pull_request: z.unknown().optional(),
});
const page = z.array(issue).max(pageSize);

function limits(headers: Headers, now: number) {
  const left = headers.get("x-ratelimit-remaining");
  const reset = headers.get("x-ratelimit-reset");
  const retry = headers.get("retry-after");
  if (
    left === null ||
    !/^\d{1,9}$/.test(left) ||
    !reset ||
    !/^\d{1,11}$/.test(reset) ||
    (retry !== null && !/^\d{1,9}$/.test(retry))
  )
    throw new SourceError("invalid_response");
  const remaining = Number(left);
  const hold = Math.max(
    retry ? now + Number(retry) * 1000 : 0,
    remaining === 0 ? Math.max(now + 60000, Number(reset) * 1000) : 0,
  );
  return { remaining, resumeAt: hold || undefined };
}

function hasNext(link: string | null, current: number) {
  if (!link) return false;
  // GitHub may use repository IDs in Link. Never forward a provider URL.
  let next = false;
  for (const part of link.split(/,\s*(?=<)/)) {
    const match = /^<([^>]+)>;\s*rel="(next|prev|first|last)"$/.exec(
      part.trim(),
    );
    const url = match && URL.parse(match[1]);
    if (
      !match ||
      !url ||
      url.origin !== "https://api.github.com" ||
      url.username ||
      url.password
    )
      throw new SourceError("invalid_response");
    if (match[2] === "next") {
      if (next || url.searchParams.get("page") !== String(current + 1))
        throw new SourceError("invalid_response");
      next = true;
    }
  }
  return next;
}

export function githubIssues(
  fetcher?: typeof fetch,
  clock = Date.now,
): Connector {
  async function read(url: URL, signal: AbortSignal, byId = false) {
    const response = await (fetcher ?? requestGitHub)(url, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "Beacon-R2-verification/0.1",
        "x-github-api-version": "2026-03-10",
      },
    });
    const status = response.status;
    if (status !== 200) await response.body?.cancel();
    if (status === 401) throw new SourceError("permission_required");
    if (
      status === 403 ||
      status === 429 ||
      (response.headers.has("retry-after") && status !== 200)
    ) {
      const now = clock();
      const seconds = Number(response.headers.get("retry-after"));
      const reset = Number(response.headers.get("x-ratelimit-reset"));
      throw new SourceError(
        "rate_limited",
        Math.max(
          now + 3600000,
          Number.isSafeInteger(seconds) && seconds <= 999999999
            ? now + seconds * 1000
            : 0,
          Number.isSafeInteger(reset) && reset <= 99999999999
            ? reset * 1000
            : 0,
        ),
      );
    }
    if (status === 410 && byId)
      return { data: null, ...limits(response.headers, clock()), link: null };
    if (status === 404 || status === 410) throw new SourceError("inaccessible");
    if (status === 422) throw new SourceError("cursor_expired");
    if (status !== 200) throw new SourceError("upstream_error");
    if (
      !/^application\/json(?:\s*;|$)/i.test(
        response.headers.get("content-type") ?? "",
      )
    ) {
      await response.body?.cancel();
      throw new SourceError("invalid_response");
    }
    const data = await readJson(response);
    if (data === null) throw new SourceError("invalid_response");
    return {
      data,
      ...limits(response.headers, clock()),
      link: response.headers.get("link"),
    };
  }
  return {
    kind: fetcher ? "fixture" : "live",
    namespace: fetcher ? "fixture_github" : githubScope,
    initialWindowSeconds: 7200,
    recheckLimit: 1,
    async fetchPage({
      scope,
      from,
      through,
      page: current,
      remainingRequests,
      signal,
    }) {
      if (scope !== githubScope) throw new SourceError("permission_required");
      if (!Number.isSafeInteger(remainingRequests) || remainingRequests < 1)
        throw new SourceError("rate_limited");
      if (
        !Number.isSafeInteger(current) ||
        current < 1 ||
        !Number.isSafeInteger(from) ||
        from <= 0 ||
        !Number.isSafeInteger(through) ||
        through < from ||
        through > 4102444800 ||
        through - from > 86400
      )
        throw new SourceError("cursor_expired");
      const url = new URL(endpoint);
      // 'since' is exclusive. Include the lower second for equal timestamp replay.
      url.search = new URLSearchParams({
        state: "all",
        sort: "updated",
        direction: "asc",
        since: new Date((from - 1) * 1000).toISOString(),
        per_page: String(pageSize),
        page: String(current),
      }).toString();
      const { data, remaining, resumeAt, link } = await read(url, signal);
      const parsed = page.safeParse(data);
      if (!parsed.success) throw new SourceError("invalid_response");
      const items = [];
      let previous = from;
      for (const row of parsed.data) {
        if (row.updated_at < previous || row.created_at > row.updated_at)
          throw new SourceError("invalid_response");
        previous = row.updated_at;
        if (row.updated_at > through || row.pull_request !== undefined)
          continue;
        items.push({
          id: String(row.number),
          url: "https://github.com/" + githubScope + "/issues/" + row.number,
          created: row.created_at,
          updated: row.updated_at,
        });
      }
      return {
        items,
        remaining,
        resumeAt,
        more: previous <= through && hasNext(link, current),
      };
    },
    async recheck(ids, signal) {
      if (ids.length !== 1 || !nativeId.safeParse(ids[0]).success)
        throw new SourceError("invalid_response");
      const { data, remaining, resumeAt } = await read(
        new URL(endpoint + "/" + ids[0]),
        signal,
        true,
      );
      if (data === null) return { present: [], remaining, resumeAt };
      const parsed = issue.safeParse(data);
      if (
        !parsed.success ||
        String(parsed.data.number) !== ids[0] ||
        parsed.data.pull_request !== undefined
      )
        throw new SourceError("invalid_response");
      return { present: ids, remaining, resumeAt };
    },
  };
}
