// Independently specified before running the evaluator. Case IDs are the join keys.
// Dispatch and receipt are different decisions (see r7).
export const labels = {
  routes: {
    r1: [1, "synthetic"],
    r2: [0, "mode_mismatch"],
    r3: [1, "synthetic"],
    r4: [0, "transfer_denied"],
    r5: [1, "synthetic"],
    r6: [0, "unavailable"],
    r7: [1, "id_mismatch"],
    r8: [0, "permission_required"],
  },
  inference: {
    i1: "synthetic",
    i2: "synthetic",
    i3: "abstained",
    i4: "quote_mismatch",
    i5: "request_mismatch",
    i6: "truncated",
    i7: "withdrawn",
  },
  // Disposition, fake calls, elapsed milliseconds, cached replay.
  attempts: {
    a1: ["synthetic", 2, 5000, true],
    a2: ["budget_blocked", 3, 35000, false],
    a3: ["timeout", 1, 60000, false],
    a4: ["reconcile", 1, 0, false],
    a5: ["synthetic", 1, 0, true],
  },
  retrieval: {
    n1: ["bowl", "tile"],
    n2: ["shelf"],
    n3: ["switch", "tray"],
    n4: [],
    n5: "permission_required",
    n6: "zero_vector",
    n7: "dimension_mismatch",
  },
  // Contextual relevance is separate from nearest-vector correctness.
  job: { n3: ["tray", "bisque"] },
  lifecycle: {
    invalidated: ["cone", "group", "lookup", "memo", "note", "study"],
    retained: ["brick", "kiln", "parallel", "rim", "wheel"],
    requeued: ["group", "lookup", "memo", "study"],
    cancelled: ["work-k"],
    blocked: ["cone", "note"],
    after: ["brick"],
    independent: ["rim"],
  },
} as const;
