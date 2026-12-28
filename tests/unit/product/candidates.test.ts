import { expect, test } from "vitest";
import type { z } from "zod";
import { clusterProblems } from "../../../src/clusters/index.ts";
import type { reportSchema } from "../../../src/clusters/statements.ts";
import { formCandidates } from "../../../src/intelligence/candidates/index.ts";
import { normalizeEvidence } from "../../../src/intelligence/normalization/index.ts";

type Report = z.infer<typeof reportSchema>;
function report(
  revisionId: string,
  text: string,
  originalPlatform: Report["originalPlatform"] = "github",
): Report {
  return {
    revisionId,
    text,
    originalPlatform,
    format: "plain",
    withdrawn: false,
    segmentId: "accounts-payable",
    contributorRef: "person-" + revisionId,
    incidentRef: "incident-" + revisionId,
    duplicateOf: null,
  };
}
const a: Report = {
  ...report(
    "rev-demo-01",
    "We cannot <b>export</b> invoices because the API times out.",
  ),
  format: "markup",
};
const b = report(
  "rev-demo-02",
  "I struggle to export invoices because the API times out. I would pay $20 for this.",
  "hacker_news",
);
const c = report(
  "rev-demo-03",
  "We can't export invoices because the API times out.",
  "reddit",
);
const d = report(
  "rev-demo-04",
  "I cannot export invoices because the API times out.",
);
const review = { reviewerRef: "reviewer-a", reason: "Same job and constraint" };

function reviewed(...groups: Report[][]) {
  const batch = {
    kind: "synthetic",
    reports: groups.flat(),
    actions: [] as {
      type: "merge";
      operationId: string;
      parents: string[];
      reviewerRef: string;
      reason: string;
    }[],
  };
  for (const [first, ...rest] of groups) {
    for (const other of rest) {
      const { clusters } = clusterProblems(batch);
      const parents = [first, other].map(
        ({ revisionId }) =>
          clusters.find((row) => row.members.includes(revisionId))!
            .clusterRevision,
      );
      batch.actions.push({
        ...review,
        type: "merge",
        operationId: "merge-" + other.revisionId,
        parents,
      });
    }
  }
  return batch;
}
const pair = reviewed([a, b]);
const first = formCandidates(pair);

test("only the independently repeated problem in two reviewed clusters gets a draft", () => {
  const repeated = { ...d, incidentRef: c.incidentRef };
  const result = formCandidates(reviewed([a, b], [c, repeated]));
  expect(result.pendingClusters).toMatchObject([
    {
      independence: {
        supportingRevisionIds: [c.revisionId],
        exclusions: [{ revisionId: d.revisionId, reason: "same_incident" }],
      },
    },
  ]);
  expect(result.candidates).toHaveLength(1);
  const draft = result.candidates[0];
  expect(draft).toMatchObject({
    status: "draft",
    segmentId: a.segmentId,
    confidence: "unmeasured",
    useCase: "export invoices",
    constraint: "the API times out",
    missingFields: ["verified_payment_evidence"],
    clusterRevision: clusterProblems(pair).clusters[0].clusterRevision,
    independence: {
      supportingRevisionIds: [a.revisionId, b.revisionId],
      platforms: ["github", "hacker_news"],
    },
  });
  expect(
    draft.supportingStatements[1].evidence.fields.buyingStatement?.normalized
      .quote,
  ).toBe("I would pay $20 for this");
  expect(draft.hypothesis.proposedWedge).toContain(draft.useCase);
  expect(draft.hypothesis.proposedWedge).toContain(draft.constraint);
  expect(result.initialResearch).toEqual([
    {
      candidateRevision: draft.candidateRevision,
      reason: "independent_accounts",
      questions: draft.hypothesis.questions,
    },
  ]);
});

test("all cited claims resolve against their exact source, even with markup and reviewed aliases", () => {
  const input = {
    ...pair,
    actions: [],
    equivalentJobs: [["archive invoices", "export invoices"]],
  };
  const parents = clusterProblems(input).comparisons[0].parents;
  const result = formCandidates({
    ...input,
    actions: [{ ...pair.actions[0], parents }],
  });
  const draft = result.candidates[0];
  expect(draft.useCase).toBe("export invoices");
  for (const { revisionId, evidence } of draft.supportingStatements) {
    const { format, text, withdrawn } = pair.reports.find(
      (r) => r.revisionId === revisionId,
    )!;
    const source = normalizeEvidence({
      kind: pair.kind,
      revisionId,
      format,
      text,
      withdrawn,
    });
    for (const span of Object.values(evidence.fields)) {
      if (span)
        expect(
          source.resolve({
            revisionId,
            fingerprint: evidence.fingerprint,
            ...span.normalized,
          }),
        ).toEqual(span);
    }
  }
});

test("one platform can prompt initial research while another is still missing", () => {
  const result = formCandidates(reviewed([a, d]));
  expect(result.initialResearch).toHaveLength(1);
  expect(result.candidates[0].missingFields).toContain(
    "second_independent_platform",
  );
});

test.each([
  { contributorRef: a.contributorRef },
  { incidentRef: null },
  { contributorRef: null },
])("unresolved or repeated provenance stays pending %j", (change) => {
  const result = formCandidates(reviewed([a, { ...b, ...change }]));
  expect(result.pendingClusters).toHaveLength(1);
  expect(result.candidates).toEqual([]);
  expect(result.initialResearch).toEqual([]);
});

test("unmerged suggestions, copies and excluded reports produce no research", () => {
  const result = formCandidates({
    kind: pair.kind,
    reports: [
      a,
      b,
      { ...c, duplicateOf: a.revisionId },
      { ...d, text: "Try our new service." },
    ],
  });
  expect(result.pendingClusters).toHaveLength(2);
  expect(result.held).toEqual([
    { revisionId: c.revisionId, reason: "duplicate" },
    { revisionId: d.revisionId, reason: "excluded" },
  ]);
  expect(result.initialResearch).toEqual([]);
});

test("duplicates and reordered reports replay identically, previous revisions suppress repeated work", () => {
  expect(
    formCandidates({
      ...pair,
      reports: [b, a, b],
      actions: [...pair.actions, ...pair.actions],
    }),
  ).toEqual(first);
  expect(
    formCandidates(pair, { previousRevisions: first.currentRevisions }),
  ).toEqual({ ...first, initialResearch: [] });
});

test("withdrawal invalidates a draft and removes the lost evidence", () => {
  const parent = first.candidates[0].clusterRevision;
  const withdraw = {
    ...review,
    type: "withdraw",
    operationId: "remove",
    parent,
    revisionId: b.revisionId,
  };
  const result = formCandidates(
    { ...pair, actions: [...pair.actions, withdraw] },
    { previousRevisions: first.currentRevisions },
  );
  expect(result.invalidatedRevisions).toEqual(first.currentRevisions);
  expect(result.currentRevisions).toEqual([]);
  expect(result.initialResearch).toEqual([]);
  expect(result.pendingClusters[0].members).toEqual([a.revisionId]);
  expect(JSON.stringify(result)).not.toContain("$20");
});

test("a withdrawal with enough remaining support rebuilds the draft from current statements", () => {
  const batch = reviewed([a, b, c]);
  const before = formCandidates(batch);
  const parent = before.candidates[0].clusterRevision;
  const withdraw = {
    ...review,
    type: "withdraw",
    operationId: "remove",
    parent,
    revisionId: b.revisionId,
  };
  const result = formCandidates(
    { ...batch, actions: [...batch.actions, withdraw] },
    { previousRevisions: before.currentRevisions },
  );
  expect(result.invalidatedRevisions).toEqual(before.currentRevisions);
  expect(result.initialResearch).toHaveLength(1);
  expect(result.candidates[0].candidateId).toBe(
    before.candidates[0].candidateId,
  );
  expect(
    result.candidates[0].supportingStatements.map((s) => s.revisionId),
  ).toEqual([a.revisionId, c.revisionId]);
  expect(JSON.stringify(result)).not.toContain("$20");
});

test("a split retires the parent and distinguishes two otherwise identical jobs", () => {
  const batch = reviewed([a, b, c, d]);
  const before = formCandidates(batch);
  const parent = before.candidates[0].clusterRevision;
  const groups = [
    [a.revisionId, b.revisionId],
    [c.revisionId, d.revisionId],
  ];
  const split = {
    ...review,
    type: "split",
    operationId: "split",
    parent,
    groups,
  };
  const result = formCandidates(
    { ...batch, actions: [...batch.actions, split] },
    { previousRevisions: before.currentRevisions },
  );
  expect(result.invalidatedRevisions).toEqual(before.currentRevisions);
  expect(result.initialResearch).toHaveLength(2);
  expect(new Set(result.candidates.map((row) => row.candidateId)).size).toBe(2);
  expect(
    result.candidates.map((row) => row.independence.supportingRevisionIds),
  ).toEqual(groups);
  expect(result.clusterInvalidations).toContainEqual({
    clusterRevision: parent,
    successors: result.candidates.map((row) => row.clusterRevision),
  });
});

test("splitting a pair into singletons does not carry over eligibility", () => {
  const split = {
    ...review,
    type: "split",
    operationId: "split",
    parent: first.candidates[0].clusterRevision,
    groups: [[a.revisionId], [b.revisionId]],
  };
  const result = formCandidates(
    { ...pair, actions: [...pair.actions, split] },
    { previousRevisions: first.currentRevisions },
  );
  expect(result.invalidatedRevisions).toEqual(first.currentRevisions);
  expect(result.pendingClusters).toHaveLength(2);
  expect(result.initialResearch).toEqual([]);
});

test("a correction only reopens the affected draft in a complete snapshot", () => {
  const before = formCandidates(reviewed([a, b], [c, d]));
  const changed = { ...b, text: b.text.replace("$20", "$30") };
  const result = formCandidates(reviewed([a, changed], [c, d]), {
    previousRevisions: before.currentRevisions,
  });
  expect(result.invalidatedRevisions).toEqual([
    before.candidates[0].candidateRevision,
  ]);
  expect(result.candidates[1]).toEqual(before.candidates[1]);
  expect(result.initialResearch).toMatchObject([
    { candidateRevision: result.candidates[0].candidateRevision },
  ]);
  expect(JSON.stringify(result)).not.toContain("$20");
});

test("rejects forged counts, non-fixtures, stale cluster reviews and injected options", () => {
  expect(() =>
    formCandidates({ ...pair, candidates: first.candidates }),
  ).toThrow("invalid_cluster_batch");
  expect(() => formCandidates({ ...pair, kind: "live" })).toThrow(
    "invalid_cluster_batch",
  );
  expect(() =>
    formCandidates({ ...pair, reports: [a, { ...b, withdrawn: true }] }),
  ).toThrow("stale_cluster");
  expect(() => formCandidates(pair, { qualified: true })).toThrow(
    "invalid_candidate_options",
  );
});
