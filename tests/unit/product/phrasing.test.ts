import { expect, test } from "vitest";
import { clusterProblems } from "../../../src/clusters/index.ts";
import {
  extractProblem,
  verifyProblemProposal,
} from "../../../src/intelligence/extraction/index.ts";

const snapshot = {
  kind: "synthetic",
  revisionId: "roles-01",
  format: "markup",
  withdrawn: false,
  text: "<p>Our <b>warehouse team</b> can’t scan bins because the <i>reader</i> freezes and this delays pickup.</p><p>This takes an hour.</p>",
};

test("a second claimed consequence needs review instead of silently replacing the first", () => {
  expect(extractProblem(snapshot).state).toBe("review");
});

test("split claims preserve the exact cited wording and reject a cause that includes its consequence", () => {
  const input = {
    ...snapshot,
    text: snapshot.text.replace("<p>This takes an hour.</p>", ""),
  };
  const evidence = extractProblem(input);
  const { actor, job, barrier, consequence } = evidence.fields;
  expect(evidence.state).toBe("extracted");
  expect(actor?.normalized.quote).toBe("Our warehouse team");
  expect(barrier?.original.quote).toBe("the <i>reader</i> freezes");
  expect(consequence?.normalized.quote).toBe("this delays pickup");
  const proposal = {
    revisionId: input.revisionId,
    fingerprint: evidence.fingerprint,
    signal: "pain",
    perspective: "firsthand",
    fields: {
      actor: actor!.normalized,
      job: job!.normalized,
      barrier: barrier!.normalized,
      consequence: consequence!.normalized,
    },
  };
  expect(verifyProblemProposal(input, proposal)).toEqual(evidence);
  const start = barrier!.normalized.start;
  const end = consequence!.normalized.end;
  const quote = evidence.basis.normalized.quote.slice(start, end);
  expect(() =>
    verifyProblemProposal(input, {
      ...proposal,
      fields: { ...proposal.fields, barrier: { start, end, quote } },
    }),
  ).toThrow("unsupported_context");
});

test.each([
  "Our team might be unable to scan bins because the cable is loose.",
  "Our staff cannot scan bins because the cable is loose and this is resolved.",
  "Our operators cannot scan bins because the cable is loose and our drivers need help.",
  "Our crew cannot scan bins because the cable is loose and this causes noise.",
  "Our crew cannot scan bins because the cable is loose and this delays packing and it blocks entry.",
  "A customer said our team cannot scan bins because the cable is loose.",
])(
  "ambiguous or indirect accounts stay out of firsthand extraction (%s)",
  (text) => {
    expect(extractProblem({ ...snapshot, format: "plain", text }).state).toBe(
      "review",
    );
  },
);

function pair(left: string, right: string) {
  return {
    kind: "synthetic",
    reports: [left, right].map((text, i) => ({
      withdrawn: false,
      revisionId: "link-" + i,
      text,
      format: "plain",
      segmentId: "warehouse",
      originalPlatform: "github",
      incidentRef: "event-" + i,
      contributorRef: "person-" + i,
      duplicateOf: null,
    })),
  };
}

test("a reviewed alias does not silently pull another phrase into the group", () => {
  const input = pair(
    "I cannot trace consignments because the log hangs.",
    "We cannot trace shipments because the log hangs.",
  );
  const suggested = clusterProblems(input);
  expect(suggested.comparisons[0].decision).toBe("suggest");
  expect(suggested.clusters).toHaveLength(2);
  expect(suggested.statements[0].evidence.fields.job?.normalized.quote).toBe(
    "trace consignments",
  );
  const reviewed = {
    ...input,
    equivalentJobs: [["trace shipments", "follow shipments"]],
  };
  expect(clusterProblems(reviewed).comparisons[0].decision).toBe("separate");
  const action = {
    type: "merge",
    parents: suggested.comparisons[0].parents,
    operationId: "op",
    reviewerRef: "reviewer",
    reason: "Check stale suggestion",
  };
  expect(() => clusterProblems({ ...reviewed, actions: [action] })).toThrow(
    "stale_cluster",
  );
});

test.each([
  ["trace a consignment", "trace multiple shipments"],
  ["trace consignments from Rome", "trace shipments from Milan"],
  ["cancel consignments", "cancel shipments"],
])("no general word substitution for %s and %s", (left, right) => {
  const input = pair(
    "We cannot " + left + " because the page hangs.",
    "I cannot " + right + " because the page hangs.",
  );
  expect(clusterProblems(input).comparisons[0].reason).toBe("different_job");
});

test("two named roles in one segment require review even with the same device issue", () => {
  const input = pair(
    "Our technicians cannot log jobs because the terminal is disconnected.",
    "Our support team cannot log jobs because the terminal is offline.",
  );
  const decision = clusterProblems(input).comparisons[0];
  expect(decision).toMatchObject({
    decision: "review",
    reason: "different_actor",
  });
  const action = {
    type: "merge",
    parents: decision.parents,
    operationId: "op",
    reviewerRef: "reviewer",
    reason: "Check role conflict",
  };
  expect(() => clusterProblems({ ...input, actions: [action] })).toThrow(
    "incompatible_merge",
  );
});
