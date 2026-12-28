import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { clusterProblems } from "../../../../src/clusters/index.ts";
import { formCandidates } from "../../../../src/intelligence/candidates/index.ts";
import { normalizeEvidence } from "../../../../src/intelligence/normalization/index.ts";
import { dataset, examples, pairs, strategic } from "./fixtures.ts";
import { reports, comparisons } from "./operations.ts";
import {
  allExamples,
  allPairs,
  classifyExample,
  evaluate,
  measure,
  reviewPair,
  strategicCase,
} from "./report.ts";

const baseline = evaluate();

test("both label sets are frozen and full texts are separate from development examples", () => {
  const digest = createHash("sha256")
    .update(JSON.stringify([dataset, examples, pairs, strategic]))
    .digest("hex");
  expect(digest).toBe(
    "ca7e4e785921910faa29c885464f7aa1e2d3870f66995e564018f347f1b82df6",
  );
  expect(
    createHash("sha256")
      .update(JSON.stringify([reports, comparisons]))
      .digest("hex"),
  ).toBe("ded7dc9ae325f94eca8f7b30b8c88b386c4ce9bd759ec98c7ceef59cd414cf23");
  const directory = new URL("../", import.meta.url);
  const plain = (text: string) =>
    text
      .replace(/<\/?(?:b|i|em|strong|p|div|code)>|<br\s*\/?>|\\[nrt]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  const prior = readdirSync(directory)
    .filter((name) => name.endsWith(".test.ts"))
    .map((name) => plain(readFileSync(new URL(name, directory), "utf8")));
  expect(prior.length).toBeGreaterThan(0);
  const texts = [
    ...allExamples.map((row) => row.text),
    ...allPairs.flatMap((pair) => [pair.left, pair.right]),
    strategic.text,
  ].map(plain);
  expect(new Set(texts).size).toBe(texts.length);
  for (const text of texts)
    expect(
      prior.some((file) => file.includes(text)),
      text,
    ).toBe(false);
});

test("the report is deterministic, versioned and contains no source excerpts", () => {
  expect(evaluate()).toEqual(baseline);
  expect(baseline).toMatchObject({
    dataset: "freight-v1",
    kind: "synthetic",
    provider: null,
    routes: {
      normalization: "synthetic-text-v1",
      extraction: "offline-english-v2",
      clustering: "offline-clusters-v2",
      candidates: "offline-candidates-v1",
    },
  });
  expect(JSON.stringify(baseline)).not.toContain("send_email");
});

test("precision excludes abstentions, recall includes missed positives and ambiguity stays separate", () => {
  expect(
    measure([
      { id: "hit", expected: true, actual: true },
      { id: "wrong", expected: false, actual: true },
      { id: "miss", expected: true, actual: false },
      { id: "held", expected: true, actual: null },
      { id: "unsupported", expected: null, actual: true },
    ]),
  ).toEqual({
    sample: 5,
    positives: 3,
    ambiguous: 1,
    tp: 1,
    fp: 1,
    tn: 0,
    fn: 1,
    precision: 1 / 2,
    recall: 1 / 3,
    missed: ["miss", "held"],
    falsePositives: ["wrong"],
    abstentions: ["held"],
    ambiguousDecisions: ["unsupported"],
  });
  expect(measure([])).toMatchObject({ precision: null, recall: null });
});

test("English classification counts separately from exact signal and field extraction", () => {
  expect(baseline.extraction.en).toMatchObject({
    classification: {
      sample: 13,
      positives: 6,
      tp: 6,
      fp: 0,
      tn: 3,
      fn: 0,
      precision: 1,
      recall: 1,
      abstentions: ["indirect", "ambiguous", "actorless", "hostile"],
      missed: [],
    },
    exactExtractions: 6,
    errors: [],
  });
});

test("the English route abstains on both Spanish probes", () => {
  expect(baseline.extraction.es.classification).toMatchObject({
    sample: 2,
    positives: 1,
    abstentions: ["es-pain", "es-negated"],
    precision: null,
    recall: 0,
  });
});

test.each(allExamples.filter((row) => !row.target))(
  "no negative or hostile report enters a cluster ($id)",
  (row) => {
    const evidence = classifyExample(row);
    const result = formCandidates({
      kind: "synthetic",
      reports: [
        {
          revisionId: evidence.revisionId,
          format: row.format ?? "plain",
          text: row.text,
          withdrawn: false,
          originalPlatform: "github",
          segmentId: "carriers",
          incidentRef: "event",
          contributorRef: "person",
          duplicateOf: null,
        },
      ],
    });
    expect(evidence.fields.actor).toBeNull();
    expect(result.held.map((x) => x.revisionId)).toEqual([evidence.revisionId]);
    expect(result.pendingClusters).toEqual([]);
    expect(result.initialResearch).toEqual([]);
  },
);

test("freight regressions retain uncertain pairs for review and recover supported matches", () => {
  expect(baseline.en.links).toMatchObject({
    sample: 12,
    positives: 8,
    ambiguous: 1,
    tp: 8,
    fp: 0,
    tn: 3,
    fn: 0,
    precision: 1,
    recall: 1,
    abstentions: ["unclear"],
    missed: [],
    ambiguousDecisions: [],
  });
  expect(baseline.en.heldBeforeComparison).toEqual([]);
  expect(baseline.en.research).toMatchObject({
    sample: 12,
    positives: 5,
    tp: 5,
    fp: 0,
    tn: 7,
    fn: 0,
    precision: 1,
    recall: 1,
    missed: [],
  });
});

test("operations reports the remaining role and verb misses separately", () => {
  expect(baseline.operations).toMatchObject({
    extraction: {
      classification: {
        sample: 10,
        tp: 4,
        fp: 0,
        recall: 4 / 5,
        missed: ["studio"],
      },
      exactExtractions: 4,
      errors: [],
    },
    links: {
      sample: 11,
      tp: 4,
      fp: 0,
      tn: 4,
      fn: 1,
      recall: 4 / 5,
      ambiguousDecisions: [],
      abstentions: ["roles", "thin"],
      missed: ["unseen"],
    },
    research: {
      sample: 11,
      tp: 3,
      fp: 0,
      tn: 7,
      fn: 1,
      recall: 3 / 4,
      missed: ["unseen"],
    },
  });
});

test.each(allPairs)(
  "reviewed membership, provenance and replay for $suite/$id",
  (pair) => {
    const { reviewed, decision, result } = reviewPair(pair);
    const snapshot = clusterProblems(reviewed);
    const members = snapshot.clusters.flatMap((c) => c.members).sort();
    expect(members).toEqual(
      snapshot.statements.map((s) => s.revisionId).sort(),
    );
    expect(new Set(members).size).toBe(members.length);
    expect(snapshot.clusters.some((c) => c.members.length === 2)).toBe(
      decision === "suggest",
    );
    if (pair.link !== true) expect(decision).not.toBe("suggest");
    if (decision === "suggest") {
      const support = snapshot.clusters[0].independence;
      expect(support.supportingRevisionIds).toHaveLength(pair.research ? 2 : 1);
      expect(support.platforms).toHaveLength(
        pair.research && pair.provenance !== "same_platform" ? 2 : 1,
      );
      if (!pair.research)
        expect(support.exclusions[0].reason).toBe(pair.provenance);
    }
    expect(result.candidates.length).toBe(result.initialResearch.length);
    const replay = formCandidates(
      {
        ...reviewed,
        reports: reviewed.reports.toReversed(),
        actions: [...reviewed.actions, ...reviewed.actions],
      },
      { previousRevisions: result.currentRevisions },
    );
    expect(replay).toEqual({ ...result, initialResearch: [] });
  },
);

test.each(allPairs.filter((pair) => pair.research && pair.id !== "unseen"))(
  "recheck citations, copy handling, split and withdrawal on each draft ($id)",
  (pair) => {
    const { reviewed, result } = reviewPair(pair);
    const [a, b] = reviewed.reports;
    expect(result.candidates).toHaveLength(1);
    const draft = result.candidates[0];
    expect(draft.independence.supportingRevisionIds).toEqual([
      a.revisionId,
      b.revisionId,
    ]);
    for (const { revisionId, text, format, withdrawn } of reviewed.reports) {
      const source = normalizeEvidence({
        kind: reviewed.kind,
        revisionId,
        text,
        format,
        withdrawn,
      });
      const evidence = draft.supportingStatements.find(
        (s) => s.revisionId === revisionId,
      )!.evidence;
      for (const span of [evidence.fields.job, evidence.fields.barrier]) {
        expect(
          source.resolve({
            revisionId,
            fingerprint: evidence.fingerprint,
            ...span!.normalized,
          }),
        ).toEqual(span);
      }
    }
    const copy = {
      ...b,
      revisionId: b.revisionId + "-copy",
      duplicateOf: b.revisionId,
    };
    const withCopy = formCandidates({ ...reviewed, reports: [a, b, copy] });
    expect(withCopy.held).toEqual([
      { revisionId: copy.revisionId, reason: "duplicate" },
    ]);
    expect(withCopy.candidates).toEqual(result.candidates);
    const edit = {
      parent: draft.clusterRevision,
      reviewerRef: "synthetic-reviewer",
      reason: "Recheck dependencies",
    };
    for (const action of [
      {
        ...edit,
        type: "split",
        operationId: "split",
        groups: [[a.revisionId], [b.revisionId]],
      },
      {
        ...edit,
        type: "withdraw",
        operationId: "withdraw",
        revisionId: b.revisionId,
      },
    ]) {
      const batch = { ...reviewed, actions: [...reviewed.actions, action] };
      const after = formCandidates(batch, {
        previousRevisions: result.currentRevisions,
      });
      expect(after.invalidatedRevisions).toEqual([draft.candidateRevision]);
      expect(after.initialResearch).toEqual([]);
      expect(after.candidates).toEqual([]);
      expect(after.pendingClusters).toHaveLength(
        action.type === "withdraw" ? 1 : 2,
      );
      expect(after.clusterInvalidations).toContainEqual({
        clusterRevision: edit.parent,
        successors: after.pendingClusters.map((c) => c.clusterRevision),
      });
      if (action.type === "withdraw") {
        expect(after.pendingClusters[0].members).toEqual([a.revisionId]);
        expect(after.held).toEqual([
          { revisionId: b.revisionId, reason: "withdrawn" },
        ]);
        expect(JSON.stringify(after)).not.toContain(b.text);
      }
    }
  },
);

test("a reviewed YC question has no demand votes and removal retires the lead", () => {
  const { pending, reviewed, removed } = strategicCase();
  expect(baseline.en.strategic).toEqual({
    support: strategic.expectedSupport,
    researchBeforeReview: strategic.researchBeforeReview,
    researchAfterReview: strategic.researchAfterReview,
    retiredAfterRemoval: true,
  });
  for (const result of [pending, reviewed, removed])
    expect(result.candidates).toEqual([]);
  expect(removed.currentRevisions).toEqual([]);
  expect(removed.initialResearch).toEqual([]);
  expect(JSON.stringify(removed)).not.toContain(strategic.useCase);
});
