import { expect, test, vi } from "vitest";
import { githubIssues } from "../../src/sources/github.ts";
import { requestGitHub } from "../../src/sources/transport.ts";

const signal = new AbortController().signal;
const input = {
  scope: "microsoft/vscode",
  from: 100,
  through: 200,
  page: 1,
  remainingRequests: 3,
  signal,
};
const headers = { "x-ratelimit-remaining": "12", "x-ratelimit-reset": "5000" };
const link =
  '<https://api.github.com/repositories/1/issues?page=2>; rel="next"';
const row = {
  number: 42,
  created_at: "1970-01-01T00:00:50Z",
  updated_at: "1970-01-01T00:01:40Z",
  body: "untrusted",
  user: { login: "discard" },
  html_url: "https://example.invalid",
};
test("GitHub only emits canonical issue references and respects the frozen window", async () => {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async () =>
    Response.json([row, { ...row, number: 43, pull_request: {} }], {
      headers: { ...headers, link },
    }),
  );
  const source = githubIssues(fetcher);
  expect(source.kind).toBe("fixture");
  expect(source.namespace).not.toBe(input.scope);
  const result = await source.fetchPage(input);
  expect(result).toEqual({
    items: [
      {
        id: "42",
        url: "https://github.com/microsoft/vscode/issues/42",
        created: 50,
        updated: 100,
      },
    ],
    remaining: 12,
    more: true,
  });
  const [address, init] = fetcher.mock.calls[0];
  const url = new URL(String(address));
  expect(url.origin + url.pathname).toBe(
    "https://api.github.com/repos/microsoft/vscode/issues",
  );
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    since: "1970-01-01T00:01:39.000Z",
    sort: "updated",
    direction: "asc",
    page: "1",
  });
  expect(init?.redirect).toBe("error");
  expect(new Headers(init?.headers).has("authorization")).toBe(false);
  fetcher.mockResolvedValueOnce(
    Response.json([{ ...row, updated_at: "1970-01-01T00:03:21Z" }], {
      headers: { ...headers, link },
    }),
  );
  expect(await source.fetchPage(input)).toMatchObject({
    items: [],
    more: false,
  });
});
test("GitHub rejects other scopes, invalid cursors, missing budget and unsafe URLs before sending", async () => {
  const fetcher = vi.fn<typeof fetch>();
  const source = githubIssues(fetcher);
  for (const invalid of [
    { scope: "another/repo" },
    { page: 0 },
    { remainingRequests: 0 },
    { through: 86501 },
  ]) {
    await expect(source.fetchPage({ ...input, ...invalid })).rejects.toThrow();
  }
  await expect(source.recheck(["../42"], signal)).rejects.toThrow();
  expect(fetcher).not.toHaveBeenCalled();
  await expect(
    requestGitHub(new URL("https://api.github.com.example.invalid"), {}),
  ).rejects.toThrow("invalid_response");
});
test("GitHub fails closed on untrusted paging hints, missing limits, invalid ordering and oversized bodies", async () => {
  for (const response of [
    Response.json([], {
      headers: {
        ...headers,
        link: link.replace("github.com", "example.invalid"),
      },
    }),
    Response.json([], {
      headers: { ...headers, link: link.replace("page=2", "page=5") },
    }),
    Response.json([]),
    Response.json([{ ...row, updated_at: "1970-01-01T00:02:00Z" }, row], {
      headers,
    }),
    Response.json([{ ...row, body: "a".repeat(1048576) }], { headers }),
  ]) {
    await expect(
      githubIssues(async () => response).fetchPage(input),
    ).rejects.toThrow("invalid_response");
  }
});
test("GitHub honors provider holds and quota exhaustion", async () => {
  for (const status of [403, 429]) {
    const source = githubIssues(
      async () =>
        new Response(null, {
          status,
          headers: { ...headers, "retry-after": "7000" },
        }),
      () => 1000,
    );
    await expect(source.fetchPage(input)).rejects.toMatchObject({
      reason: "rate_limited",
      resumeAt: 7001000,
    });
  }
  const empty = githubIssues(
    async () =>
      Response.json([], {
        headers: { ...headers, "x-ratelimit-remaining": "0" },
      }),
    () => 1000,
  );
  expect(await empty.fetchPage(input)).toMatchObject({
    remaining: 0,
    resumeAt: 5000000,
  });
});
test("GitHub reconciliation requires a matching issue or explicit removal", async () => {
  const recheck = (response: Response) =>
    githubIssues(async () => response).recheck(["42"], signal);
  expect(await recheck(Response.json(row, { headers }))).toMatchObject({
    present: ["42"],
  });
  expect(
    await recheck(new Response(null, { status: 410, headers })),
  ).toMatchObject({ present: [] });
  await expect(
    recheck(new Response(null, { status: 404, headers })),
  ).rejects.toThrow("inaccessible");
  await expect(
    recheck(Response.json({ ...row, number: 44 }, { headers })),
  ).rejects.toThrow("invalid_response");
  await expect(recheck(new Response(null, { status: 401 }))).rejects.toThrow(
    "permission_required",
  );
});
