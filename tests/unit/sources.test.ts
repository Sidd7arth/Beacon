import { expect, test, vi } from "vitest";
import {
  checkAccess,
  SourceError,
  sourceIds,
} from "../../src/sources/contract.ts";
import { stackExchange } from "../../src/sources/stack-exchange.ts";
import {
  publicAnswers,
  requestStackExchange,
} from "../../src/sources/transport.ts";

const clock = new Date("2026-12-26T04:30:00Z");
test("the seven descriptors are distinct and report independent blocks", () => {
  const blocked = {
    enabled: false,
    revision: 1,
    scope: null,
    reviewed_at: new Date(+clock - 1000),
    expires_at: clock,
    revoked_at: null,
    collection: true,
    storage: true,
    zero_cost: true,
    hold_until: new Date(+clock + 10000),
  };
  expect(new Set(sourceIds).size).toBe(7);
  expect(checkAccess("yc_rfs", blocked, clock, false)).toMatchObject({
    strategic: true,
    state: "disabled",
    reasons: [
      "disabled",
      "permission_required",
      "not_configured",
      "rate_limited",
    ],
  });
  expect(
    checkAccess(
      "stack_exchange",
      { ...blocked, enabled: true, expires_at: new Date(+clock + 1000) },
      clock,
      false,
    ).state,
  ).toBe("not_configured");
});

const request = {
  scope: "postgresql",
  from: 100,
  through: 200,
  page: 2,
  remainingRequests: 10,
  signal: new AbortController().signal,
};
test("only public DNS answers for the fixed TLS destination are accepted", async () => {
  const publicIPs = ["8.8.8.8", "2606:4700:4700::1111"];
  expect(publicAnswers(publicIPs)).toBe(true);
  expect(publicAnswers([])).toBe(false);
  for (const blocked of [
    "invalid",
    "127.0.0.1",
    "169.254.169.254",
    "10.0.0.1",
    "192.168.1.2",
    "::1",
    "fe80::1",
    "::ffff:8.8.8.8",
    "2001:db8::1",
    "fc00::1",
  ]) {
    expect(publicAnswers([...publicIPs, blocked])).toBe(false);
  }
  for (const url of [
    "https://127.0.0.1/",
    "http://api.stackexchange.com/",
    "https://api.stackexchange.com:123/",
    "https://user@api.stackexchange.com/",
  ]) {
    await expect(requestStackExchange(new URL(url), {})).rejects.toMatchObject({
      reason: "invalid_response",
    });
  }
});
test("HTTP 400 method failures preserve permissions, throttle hints and cursor semantics", async () => {
  for (const [error_id, reason] of [
    [401, "permission_required"],
    [403, "permission_required"],
    [405, "permission_required"],
    [400, "cursor_expired"],
    [502, "rate_limited"],
    [503, "rate_limited"],
    [500, "upstream_error"],
  ]) {
    const client = stackExchange(async () =>
      Response.json({ error_id }, { status: 400 }),
    );
    expect(client.kind).toBe("fixture");
    await expect(client.fetchPage(request)).rejects.toMatchObject({ reason });
  }
  const client = stackExchange(
    async () =>
      Response.json(
        { error_id: 502, backoff: 9000 },
        { status: 400, headers: { "retry-after": "7200" } },
      ),
    () => +clock,
  );
  await expect(client.fetchPage(request)).rejects.toMatchObject({
    reason: "rate_limited",
    resumeAt: +clock + 9000000,
  });
});
test("malformed and incomplete removal checks cannot authorize deletion", async () => {
  const question = { question_id: 1, creation_date: 20 };
  for (const response of [
    Response.json({
      items: [question, question],
      has_more: false,
      quota_remaining: 4,
    }),
    Response.json({ items: [], has_more: true, quota_remaining: 4 }),
    Response.json(
      { items: [], has_more: false, quota_remaining: 4 },
      { status: 206 },
    ),
    new Response('{"items":[],"has_more":false,"quota_remaining":4}'),
    new Response("bad", { headers: { "content-type": "application/json" } }),
    new Response("x".repeat(1024 * 1024 + 1), {
      headers: { "content-type": "application/json" },
    }),
  ]) {
    await expect(
      stackExchange(async () => response).recheck(["1", "2"], request.signal),
    ).rejects.toMatchObject({ reason: "invalid_response" });
  }
});
test("Stack Exchange normalizes references and honors page parameters, quota and backoff", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(
    Response.json({
      items: [
        {
          question_id: 15,
          creation_date: 120,
          last_edit_date: 140,
          title: "Discarded fixture text",
        },
      ],
      has_more: true,
      quota_remaining: 5,
      backoff: 120,
    }),
  );
  const page = await stackExchange(fetcher, () => +clock).fetchPage(request);
  expect(page).toEqual({
    items: [
      {
        id: "15",
        url: "https://stackoverflow.com/questions/15",
        created: 120,
        updated: 140,
      },
    ],
    more: true,
    remaining: 5,
    resumeAt: +clock + 120000,
  });
  const [url, options] = fetcher.mock.calls[0];
  expect(String(url)).toContain("https://api.stackexchange.com/2.3/questions?");
  expect(new URL(String(url)).searchParams.get("page")).toBe("2");
  expect(options).toMatchObject({ redirect: "error", method: "GET" });
});
test("Stack Exchange bounds response size and treats HTTP errors as explicit outcomes", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      new Response(null, { status: 429, headers: { "Retry-After": "7200" } }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 410 }))
    .mockResolvedValueOnce(new Response("x".repeat(1024 * 1024 + 1)));
  const client = stackExchange(fetcher, () => +clock);
  await expect(client.fetchPage(request)).rejects.toMatchObject({
    reason: "rate_limited",
    resumeAt: +clock + 7200000,
  });
  await expect(client.fetchPage(request)).rejects.toMatchObject({
    reason: "inaccessible",
  });
  await expect(client.fetchPage(request)).rejects.toMatchObject({
    reason: "invalid_response",
  });
  await expect(
    client.fetchPage({ ...request, scope: "bad&site=elsewhere" }),
  ).rejects.toBeInstanceOf(SourceError);
  await expect(
    client.fetchPage({ ...request, remainingRequests: 0 }),
  ).rejects.toMatchObject({ reason: "rate_limited" });
  await expect(
    client.fetchPage({ ...request, through: request.from - 1 }),
  ).rejects.toMatchObject({ reason: "cursor_expired" });
  expect(fetcher).toHaveBeenCalledTimes(3);
});
test("Stack Exchange limits deletion checks to requested IDs and detects quota exhaustion", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({ items: [], has_more: false, quota_remaining: 0 }),
    )
    .mockResolvedValueOnce(
      Response.json({
        items: [{ question_id: 19, creation_date: 120 }],
        has_more: false,
        quota_remaining: 10,
      }),
    );
  const connector = stackExchange(fetcher, () => +clock);
  await expect(connector.recheck(["12"], request.signal)).resolves.toEqual({
    present: [],
    remaining: 0,
    resumeAt: +new Date("2026-12-27T00:00:00Z"),
  });
  await expect(connector.recheck(["12"], request.signal)).rejects.toMatchObject(
    { reason: "invalid_response" },
  );
});
