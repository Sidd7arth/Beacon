import { expect, test } from "vitest";
import { clusterProblems } from "../../../src/clusters/index.ts";

// Separate synthetic examples written after the development cases. Neither
// job nor barrier aliases are supplied. Labels apply to proposed links only.
const pairs: Array<
  ["suggest" | "separate" | "review", string, string, string?]
> = [
  [
    "suggest",
    "We cannot publish release notes because the editor freezes.",
    "I struggle to publish release notes because the editor freezes.",
  ],
  [
    "suggest",
    "I can't schedule pickups because the calendar locks.",
    "We cannot schedule pickups because the calendar locks.",
  ],
  [
    "suggest",
    "I cannot restore backups because the disk fills up.",
    "We struggle to restore backups because the disk fills up.",
  ],
  [
    "separate",
    "I cannot upload photos because the app crashes.",
    "We cannot delete photos because the app crashes.",
  ],
  [
    "separate",
    "We cannot print tickets because the printer jams.",
    "I cannot print tickets because the queue freezes.",
  ],
  [
    "separate",
    "I cannot book shifts because the rota resets.",
    "We struggle to book shifts because the rota resets.",
    "agency",
  ],
  [
    "review",
    "We cannot archive records.",
    "I struggle to archive records because the storage limit is reached.",
  ],
  [
    "review",
    "I need to sync contacts.",
    "We cannot sync contacts because the connection drops.",
  ],
  ["review", "I cannot select seats.", "We struggle to select seats."],
];

test.each(pairs)(
  "held-out synthetic decision %s for %s",
  (expected, left, right, segment = "operator") => {
    const batch = {
      kind: "synthetic",
      reports: [left, right].map((text, i) => ({
        revisionId: "case-" + i,
        text,
        format: "plain",
        withdrawn: false,
        segmentId: i ? segment : "operator",
        originalPlatform: i ? "github" : "stack_exchange",
        contributorRef: "contributor-" + i,
        incidentRef: "incident-" + i,
        duplicateOf: null,
      })),
    };
    const result = clusterProblems(batch);
    expect(result.clusters).toHaveLength(2);
    expect(result.comparisons).toMatchObject([{ decision: expected }]);
    const reviewed = () =>
      clusterProblems({
        ...batch,
        actions: [
          {
            type: "merge",
            operationId: "test-merge",
            reviewerRef: "synthetic-reviewer",
            reason: "Exercise the pair decision",
            parents: result.comparisons[0].parents,
          },
        ],
      });
    if (expected === "suggest")
      expect(reviewed().clusters[0].members).toEqual(["case-0", "case-1"]);
    else expect(reviewed).toThrow("incompatible_merge");
  },
);
