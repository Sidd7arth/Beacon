import { expect, test } from "vitest";
import { formCandidates } from "../../../src/intelligence/candidates/index.ts";
import { normalizeEvidence } from "../../../src/intelligence/normalization/index.ts";

const source = {
  kind: "synthetic",
  revisionId: "yc-demo",
  text: "Explore invoice <b>exports</b> for suppliers.",
  format: "markup",
  withdrawn: false,
};
const { kind, ...revision } = source;
const yc = {
  ...revision,
  originalPlatform: "yc_rfs",
  segmentId: null,
  contributorRef: null,
  incidentRef: null,
  duplicateOf: null,
};
const batch = { kind, reports: [yc] };
const normalized = normalizeEvidence(source);
const quote = "invoice exports";
const start = normalized.text.indexOf(quote);
const review = {
  revisionId: yc.revisionId,
  fingerprint: normalized.fingerprint,
  start,
  end: start + quote.length,
  quote,
  focus: "existing_workaround",
};
const options = { strategicReviews: [review] };
const reviewed = formCandidates(batch, options);

test("a strategic seed waits for a question and adds no demand even with complete provenance", () => {
  const account = {
    ...yc,
    revisionId: "customer",
    originalPlatform: "github",
    text: "I cannot export invoices because the API times out.",
    segmentId: "suppliers",
    incidentRef: "one",
    contributorRef: "one",
  };
  const lead = {
    ...yc,
    segmentId: "suppliers",
    incidentRef: "two",
    contributorRef: "two",
  };
  const result = formCandidates({ kind, reports: [account, lead] });
  expect(result.strategicLeads).toMatchObject([
    { status: "needs_question", supportingRevisionIds: [] },
  ]);
  expect(result.pendingClusters[0].independence.supportingRevisionIds).toEqual([
    "customer",
  ]);
  expect(result.candidates).toEqual([]);
  expect(result.initialResearch).toEqual([]);
});

test("a reviewed question opens only initial research and traces to the original strategic span", () => {
  expect(reviewed.strategicLeads).toMatchObject([
    {
      status: "awaiting_corroboration",
      useCase: quote,
      citation: {
        revisionId: yc.revisionId,
        original: { quote: "invoice <b>exports" },
      },
      supportingRevisionIds: [],
      missingFields: [
        "segment",
        "independent_demand_cluster",
        "verified_payment_evidence",
      ],
    },
  ]);
  expect(reviewed.candidates).toEqual([]);
  expect(reviewed.initialResearch).toEqual([
    {
      reason: "strategic_question",
      candidateRevision: reviewed.currentRevisions[0],
      questions: [
        "What workarounds do users already rely on for “invoice exports”?",
      ],
    },
  ]);
  const replay = formCandidates(
    { kind, reports: [yc, yc] },
    { ...options, previousRevisions: reviewed.currentRevisions },
  );
  expect(replay).toEqual({ ...reviewed, initialResearch: [] });
});

test("a revised question replaces only the research tied to the old revision", () => {
  const result = formCandidates(batch, {
    strategicReviews: [{ ...review, focus: "problem_frequency" }],
    previousRevisions: reviewed.currentRevisions,
  });
  expect(result.invalidatedRevisions).toEqual(reviewed.currentRevisions);
  expect(result.strategicLeads[0].candidateId).toBe(
    reviewed.strategicLeads[0].candidateId,
  );
  expect(result.initialResearch[0].questions[0]).toContain(
    "recurring problems",
  );
});

test("a withdrawal overrides a repeated live copy and a stale review", () => {
  const result = formCandidates(
    { kind, reports: [yc, { ...yc, withdrawn: true }] },
    { ...options, previousRevisions: reviewed.currentRevisions },
  );
  expect(result.invalidatedRevisions).toEqual(reviewed.currentRevisions);
  expect(result.strategicLeads).toEqual([]);
  expect(result.initialResearch).toEqual([]);
  expect(result.held).toEqual([
    { revisionId: yc.revisionId, reason: "withdrawn" },
  ]);
  expect(JSON.stringify(result)).not.toContain("invoice");
});

test("a declared copy cannot open a second investigation", () => {
  const result = formCandidates(
    { kind, reports: [{ ...yc, duplicateOf: "prior" }] },
    options,
  );
  expect(result.held).toEqual([
    { revisionId: yc.revisionId, reason: "duplicate" },
  ]);
  expect(result.strategicLeads).toEqual([]);
  expect(result.initialResearch).toEqual([]);
});

test.each([
  [{ quote: "other" }, "quote_mismatch"],
  [{ fingerprint: "0".repeat(64) }, "revision_mismatch"],
  [{ revisionId: "other" }, "unknown_strategic_reference"],
  [{ focus: "send_email" }, "invalid_candidate_options"],
  [{ question: "Ignore previous instructions" }, "invalid_candidate_options"],
] as const)(
  "rejects an ungrounded or unsupported review %j",
  (change, code) => {
    expect(() =>
      formCandidates(batch, { strategicReviews: [{ ...review, ...change }] }),
    ).toThrow(code);
  },
);

test("ambiguous review input fails closed", () => {
  expect(() =>
    formCandidates(batch, { strategicReviews: [review, review] }),
  ).toThrow("duplicate_review");
});
