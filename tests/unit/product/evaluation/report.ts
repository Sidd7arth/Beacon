import { isDeepStrictEqual } from "node:util";
import { clusterProblems } from "../../../../src/clusters/index.ts";
import { formCandidates } from "../../../../src/intelligence/candidates/index.ts";
import { extractProblem } from "../../../../src/intelligence/extraction/index.ts";
import { fields } from "../../../../src/intelligence/extraction/rules.ts";
import { normalizeEvidence } from "../../../../src/intelligence/normalization/index.ts";
import { dataset, examples, pairs, strategic } from "./fixtures.ts";
import { comparisons, reports } from "./operations.ts";

const operationsDataset = "operations-v1";
// Namespace IDs before mixing the two test sets. Labels such as "direction"
// may legitimately describe different reports in different evaluations.
export const allExamples = [
  ...examples.map((row) => ({ ...row, suite: dataset })),
  ...reports.map((row) => ({ ...row, suite: operationsDataset })),
];
export const allPairs = [
  ...pairs.map((row) => ({ ...row, suite: dataset })),
  ...comparisons.map((row) => ({ ...row, suite: operationsDataset })),
];

type Observation = {
  id: string;
  expected: boolean | null;
  actual: boolean | null;
};

// A review is neither a positive nor a negative decision. Abstentions on
// positives still cost recall. An ambiguous label has no binary ground truth.
export function measure(rows: Observation[]) {
  const counts = { tp: 0, fp: 0, tn: 0, fn: 0 };
  const abstentions: string[] = [];
  const missed: string[] = [];
  const falsePositives: string[] = [];
  const ambiguousDecisions: string[] = [];
  const positives = rows.filter((r) => r.expected === true).length;
  for (const { id, expected, actual } of rows) {
    if (actual === null) abstentions.push(id);
    if (expected === null) {
      if (actual !== null) ambiguousDecisions.push(id);
      continue;
    }
    if (expected && actual !== true) missed.push(id);
    if (actual === null) continue;
    if (actual && !expected) falsePositives.push(id);
    if (expected) counts[actual ? "tp" : "fn"]++;
    else counts[actual ? "fp" : "tn"]++;
  }
  const predicted = counts.tp + counts.fp;
  return {
    sample: rows.length,
    positives,
    ambiguous: rows.filter((r) => r.expected === null).length,
    ...counts,
    precision: predicted ? counts.tp / predicted : null,
    recall: positives ? counts.tp / positives : null,
    missed,
    falsePositives,
    abstentions,
    ambiguousDecisions,
  };
}

export function classifyExample(example: (typeof allExamples)[number]) {
  const { id, text, format = "plain" } = example;
  const input = {
    kind: "synthetic",
    revisionId: example.suite + "-" + id,
    format,
    text,
    withdrawn: false,
  };
  const result = extractProblem(input);
  const source = normalizeEvidence(input);
  const spans = [result.basis, ...Object.values(result.fields)];
  for (const span of spans) {
    if (!span) continue;
    const resolved = source.resolve({
      revisionId: span.revisionId,
      fingerprint: span.fingerprint,
      ...span.normalized,
    });
    if (
      !isDeepStrictEqual(resolved, span) ||
      text.slice(span.original.start, span.original.end) !== span.original.quote
    )
      throw Error("invalid_citation: " + id);
  }
  return result;
}

function extractionReport(
  language: (typeof examples)[number]["language"],
  suite: string = dataset,
) {
  const errors: { id: string; mismatches: string[] }[] = [];
  const rows = allExamples
    .filter((row) => row.suite === suite && row.language === language)
    .map((row) => {
      const { id, target } = row;
      const result = classifyExample(row);
      const actual =
        result.state === "review" ? null : result.state === "extracted";
      if (target && actual) {
        const mismatches: string[] = fields.filter(
          (field) =>
            result.fields[field]?.normalized.quote !== target.fields[field],
        );
        if (target.signal !== result.signal) mismatches.push("signal");
        if (result.perspective !== "firsthand") mismatches.push("perspective");
        if (mismatches.length) errors.push({ id, mismatches });
      }
      return { id, expected: target !== null, actual };
    });
  const classification = measure(rows);
  return {
    classification,
    exactExtractions: classification.tp - errors.length,
    errors,
  };
}

function report(suite: string, id: string, text: string) {
  return {
    revisionId: suite + "-" + id,
    text,
    format: "plain",
    withdrawn: false,
    segmentId: "carriers",
    originalPlatform: "github",
    contributorRef: "person-" + id,
    incidentRef: "event-" + id,
    duplicateOf: null,
  };
}

// Exercise every suggestion through the real review API, without giving
// the fixture labels to the reviewer or supplying any phrase equivalences.
export function reviewPair({
  suite,
  id,
  left,
  right,
  provenance,
}: (typeof allPairs)[number]) {
  const a = report(suite, id + "-a", left);
  const b = report(suite, id + "-b", right);
  const reports = [
    a,
    {
      ...b,
      originalPlatform:
        provenance === "same_platform" ? a.originalPlatform : "hacker_news",
      segmentId: provenance === "other_segment" ? "visitors" : a.segmentId,
      contributorRef:
        provenance === "same_contributor" ? a.contributorRef : b.contributorRef,
      incidentRef:
        provenance === "unknown_incident"
          ? null
          : provenance === "same_incident"
            ? a.incidentRef
            : b.incidentRef,
    },
  ];
  const batch = { kind: "synthetic", reports };
  const comparison = clusterProblems(batch).comparisons.at(0);
  const actions =
    comparison?.decision === "suggest"
      ? [
          {
            type: "merge",
            operationId: "join-" + id,
            parents: comparison.parents,
            reviewerRef: "synthetic-reviewer",
            reason: "Exercise suggested link",
          },
        ]
      : [];
  const reviewed = { ...batch, actions };
  return {
    reviewed,
    decision: comparison?.decision ?? "held",
    result: formCandidates(reviewed),
  };
}

export function strategicCase() {
  const row = {
    ...report(dataset, "strategic", strategic.text),
    originalPlatform: "yc_rfs",
  };
  const { revisionId, text, format, withdrawn } = row;
  const batch = { kind: "synthetic", reports: [row] };
  const source = normalizeEvidence({
    kind: batch.kind,
    revisionId,
    text,
    format,
    withdrawn,
  });
  const start = source.text.indexOf(strategic.useCase);
  const strategicReviews = [
    {
      revisionId,
      fingerprint: source.fingerprint,
      start,
      end: start + strategic.useCase.length,
      quote: strategic.useCase,
      focus: "problem_frequency",
    },
  ];
  const pending = formCandidates(batch);
  const reviewed = formCandidates(batch, {
    strategicReviews,
    previousRevisions: pending.currentRevisions,
  });
  const removed = formCandidates(
    { ...batch, reports: [{ ...row, withdrawn: true }] },
    {
      strategicReviews,
      previousRevisions: reviewed.currentRevisions,
    },
  );
  return { pending, reviewed, removed };
}

function evaluatePairs(suite: string) {
  const trials = allPairs
    .filter((pair) => pair.suite === suite)
    .map((pair) => ({ pair, ...reviewPair(pair) }));
  return {
    links: measure(
      trials.map(({ pair, decision }) => ({
        id: pair.id,
        expected: pair.link,
        actual:
          decision === "review" || decision === "held"
            ? null
            : decision === "suggest",
      })),
    ),
    heldBeforeComparison: trials
      .filter((t) => t.decision === "held")
      .map((t) => t.pair.id),
    research: measure(
      trials.map(({ pair, result }) => ({
        id: pair.id,
        expected: pair.research,
        actual: result.initialResearch.length > 0,
      })),
    ),
  };
}

export function evaluate() {
  const evidence = classifyExample(allExamples[0]);
  const { clusterVersion, routeRevision } = formCandidates({
    kind: "synthetic",
    reports: [],
  });
  const { pending, reviewed, removed } = strategicCase();
  return {
    dataset,
    kind: "synthetic",
    provider: null,
    routes: {
      normalization: evidence.normalizerVersion,
      extraction: evidence.routeRevision,
      clustering: clusterVersion,
      candidates: routeRevision,
    },
    operations: {
      dataset: operationsDataset,
      language: "en",
      extraction: extractionReport("en", operationsDataset),
      ...evaluatePairs(operationsDataset),
    },
    extraction: { en: extractionReport("en"), es: extractionReport("es") },
    en: {
      ...evaluatePairs(dataset),
      strategic: {
        support: reviewed.strategicLeads[0].supportingRevisionIds.length,
        researchBeforeReview: pending.initialResearch.length > 0,
        researchAfterReview: reviewed.initialResearch.length > 0,
        retiredAfterRemoval: removed.invalidatedRevisions.includes(
          reviewed.currentRevisions[0],
        ),
      },
    },
  };
}

if (import.meta.main) console.log(JSON.stringify(evaluate(), null, 2));
