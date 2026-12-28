import { expect, test } from "vitest";
import {
  summarizeIndependence,
  type ReviewedAccount,
} from "../../../src/intelligence/independence/index.ts";

const scope = { problemId: "reconciliation", segmentId: "small-teams" };
const first: ReviewedAccount = {
  ...scope,
  revisionId: "rev-demo-01",
  originalPlatform: "github",
  contributorRef: "person-a",
  incidentRef: "incident-a",
  firsthand: true,
  duplicateOf: null,
  withdrawn: false,
};
const second: ReviewedAccount = {
  ...first,
  revisionId: "rev-demo-02",
  originalPlatform: "hacker_news",
  contributorRef: "person-b",
  incidentRef: "incident-b",
};

function summarize(...accounts: ReviewedAccount[]) {
  return summarizeIndependence({ ...scope, kind: "synthetic", accounts });
}

test("keeps a single account traceable and distinguishes an empty input", () => {
  expect(summarize()).toMatchObject({
    supportingRevisionIds: [],
    platforms: [],
    exclusions: [],
  });
  expect(summarize(first)).toEqual({
    ...scope,
    kind: "synthetic",
    supportingRevisionIds: ["rev-demo-01"],
    platforms: ["github"],
    exclusions: [],
  });
});

test("an explicit cross-post never becomes an original, even if the original is gone", () => {
  const copy = { ...second, duplicateOf: first.revisionId };
  expect(summarize(first, copy)).toMatchObject({
    supportingRevisionIds: [first.revisionId],
    platforms: ["github"],
    exclusions: [
      {
        revisionId: copy.revisionId,
        reason: "duplicate",
        relatedRevisionId: first.revisionId,
      },
    ],
  });
  expect(summarize(copy).supportingRevisionIds).toEqual([]);
});

test.each([
  [{ contributorRef: first.contributorRef }, "same_contributor"],
  [{ incidentRef: first.incidentRef }, "same_incident"],
  [{ originalPlatform: "yc_rfs" }, "strategic"],
  [{ originalPlatform: null }, "unknown_origin"],
  [{ contributorRef: null }, "unknown_contributor"],
  [{ incidentRef: null }, "unknown_incident"],
  [{ firsthand: null }, "unknown_firsthand"],
  [{ firsthand: false }, "not_firsthand"],
  [{ problemId: "other" }, "out_of_scope"],
  [{ segmentId: "other" }, "out_of_scope"],
] as const)("does not credit %o (%s)", (change, reason) => {
  expect(summarize(first, { ...second, ...change })).toMatchObject({
    supportingRevisionIds: [first.revisionId],
    platforms: ["github"],
    exclusions: [{ revisionId: second.revisionId, reason }],
  });
});

test("two independent incidents within one platform contribute only one family", () => {
  expect(
    summarize(first, { ...second, originalPlatform: "github" }),
  ).toMatchObject({
    supportingRevisionIds: [first.revisionId, second.revisionId],
    platforms: ["github"],
    exclusions: [],
  });
});

test("replay and reordering preserve the two independent originals and exclusions", () => {
  const copy = {
    ...second,
    revisionId: "rev-demo-03",
    duplicateOf: second.revisionId,
  };
  const result = summarize(first, second, copy);
  expect(result).toMatchObject({
    supportingRevisionIds: [first.revisionId, second.revisionId],
    platforms: ["github", "hacker_news"],
    exclusions: [{ revisionId: copy.revisionId, reason: "duplicate" }],
  });
  expect(summarize(copy, second, first, { ...first }, second, copy)).toEqual(
    result,
  );
});

test("two platforms, two people and two incidents can still lack an independent pair", () => {
  // The HN report shares the first GitHub incident and the second GitHub author.
  const overlap = {
    ...second,
    revisionId: "rev-demo-03",
    incidentRef: first.incidentRef,
  };
  const result = summarize(
    first,
    { ...second, originalPlatform: "github" },
    overlap,
  );
  expect(result.platforms).toEqual(["github"]);
  expect(result.supportingRevisionIds).toEqual([
    first.revisionId,
    second.revisionId,
  ]);
});

test.each(["github", "hacker_news"] as const)(
  "a conflicting first record cannot hide a later independent pair with %s",
  (originalPlatform) => {
    const third = {
      ...second,
      originalPlatform,
      revisionId: "rev-demo-03",
      incidentRef: first.incidentRef,
    };
    const another = {
      ...second,
      originalPlatform: "github" as const,
      contributorRef: first.contributorRef,
    };
    const result = summarize(first, another, third);
    expect(result.supportingRevisionIds).toEqual([
      another.revisionId,
      third.revisionId,
    ]);
    expect(result.platforms).toEqual(
      originalPlatform === "github" ? ["github"] : ["github", "hacker_news"],
    );
    expect(summarize(third, first, another)).toEqual(result);
  },
);

test("prefers cross-platform evidence over an earlier same-platform pair and retains other accounts", () => {
  const samePlatform = { ...second, originalPlatform: first.originalPlatform };
  const later = { ...second, revisionId: "rev-demo-03" };
  const extra = {
    ...first,
    revisionId: "rev-demo-04",
    contributorRef: "person-c",
    incidentRef: "incident-c",
  };
  expect(summarize(first, samePlatform, later, extra)).toMatchObject({
    supportingRevisionIds: [
      first.revisionId,
      later.revisionId,
      extra.revisionId,
    ],
    platforms: ["github", "hacker_news"],
    exclusions: [
      {
        revisionId: samePlatform.revisionId,
        relatedRevisionId: later.revisionId,
      },
    ],
  });
});

test("withdrawal wins over replay of the same revision and removes corroboration", () => {
  const withdrawn = { ...second, withdrawn: true };
  const result = summarize(first, withdrawn);
  expect(result).toMatchObject({
    supportingRevisionIds: [first.revisionId],
    platforms: ["github"],
    exclusions: [{ revisionId: second.revisionId, reason: "withdrawn" }],
  });
  expect(summarize(second, withdrawn, first)).toEqual(result);
  expect(summarize(withdrawn, first, second)).toEqual(result);
});

test("contradictory metadata for one revision leaves its origin unresolved", () => {
  const conflict = { ...second, originalPlatform: first.originalPlatform };
  const result = summarize(second, conflict, first);
  expect(result).toMatchObject({
    supportingRevisionIds: [first.revisionId],
    exclusions: [
      { revisionId: second.revisionId, reason: "conflicting_revision" },
    ],
  });
  expect(summarize(first, conflict, second)).toEqual(result);
});

test("rejects unrecognized platforms, usernames and malformed references", () => {
  const live = { ...scope, kind: "live", accounts: [first] };
  expect(() =>
    summarizeIndependence(live as Parameters<typeof summarizeIndependence>[0]),
  ).toThrow();
  for (const invalid of [
    { originalPlatform: "unregistered" },
    { username: "same-display-name" },
    { contributorRef: " " },
    { incidentRef: "" },
    { withdrawn: "false" },
  ]) {
    expect(() =>
      summarize({ ...first, ...invalid } as ReviewedAccount),
    ).toThrow();
  }
});
