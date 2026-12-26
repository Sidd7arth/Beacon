# Roadmap 6 — Opportunity selection engine

**Not started** · Depends on [R5](./ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) · Next [R7](./ROADMAP-07-OPERATIONS-AND-PUBLICATION.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The founder can reproduce a verdict, compare all three modes, and understand why even an attractive business stayed off the shortlist.

## 2. Preconditions and dependencies

R5 accepted. Review exact G1–G8 rules, commercial and confidence weights, thresholds, material changes and proposed mode defaults before activating the first ruleset.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [OPPORTUNITY_EVALUATION](../OPPORTUNITY_EVALUATION.md), [DATA_MODEL](../DATA_MODEL.md), [AGENT_WORKFLOWS](../AGENT_WORKFLOWS.md), [SCHEDULING_AND_PUBLICATION](../SCHEDULING_AND_PUBLICATION.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Versioned rubric, two scores, mandatory commercial checks, independent challenge, canonical identity, ranking, owner fit, near misses, historical comparison and shortlist contract.

## 4. Out of scope

No production scheduling, published report writes, owner UI or automatic changes to scoring philosophy.

## 5. Components and contracts

Evaluate(candidateRevision, evidenceSet, ruleset, asOf) returns grades, cited rationales, gate reasons, verdict and change delta. Rank(evaluationIDs, mode, profileRevision, publicationHistory) returns distinct ordered IDs, winning comparisons, pending and rejected sets. No gating supplied by a model.

## 6. Ordered tasks

1. Validate and store immutable rubric versions with explicit missingness and integer arithmetic. Reject missing dimensions, invalid grades and non-100 totals.
2. Evaluate independent incident and platform counts, buyer evidence, commercial viability, feasibility and current skeptical review. Record every failed or unresolved check.
3. Resolve candidate aliases and prior selection identities. Compare against prior published snapshots and classify a material change with an explicit causal reason.
4. Implement Overall, Balanced and Personalized as deterministic views over the same eligible population. Compare tie cases and keep profile changes out of historical snapshots.
5. Produce a controlled decision ledger with an accepted, rejected, pending, unchanged, materially updated and zero-result example. Independently replay from persisted inputs.

## 7. Tests and commands

npm run test:unit and npm run test:integration. Store gate-by-gate fixture outputs, ordered IDs and repeated evaluation hashes under a frozen time and ruleset.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R6.1 | Test all grades 3, invalid totals 99 and 101, exact 70/65 and one quarter point below each. | Both uniform scores equal 75. Invalid versions cannot activate. Boundary comparison uses unrounded values. |
| R6.2 | Use high scores with one platform, syndicated copies, YC plus a complaint, no buyer proof or failed challenge. | Each is excluded in all modes with its own reason. Two original accounts plus credible payment can clear G2 and G3 only. |
| R6.3 | Compare a crowded segment with a proven wedge to an empty search with no market evidence. | Qualified crowded fixture can pass. No automatic reward for zero competitors and no bypass of feasibility. |
| R6.4 | Rank 12 eligible, tied and zero eligible candidates. Change owner profile then replay the saved version. | Each view returns at most five unique IDs. Stable tie ordering, meaningful mode differences and empty result. Original remains reproducible. |
| R6.5 | Replay an alias, a cosmetic change and a new buyer record affecting economics. | Alias and cosmetic repeat stay out. Material update records the delta, comparison and one next action. |

## 9. Security, privacy, cost and source policy

Avoid exposing private owner profile facts in model prompts or published comparison text. Recheck evidence permissions, preserve decision versions and prevent owner annotations from waiving gates.

## 10. Risks and unresolved questions

Sparse authorized evidence may legitimately leave zero results. Historical labels may be withdrawn. Keep blocked proof visible. Never adjust weights to meet an output quota.

## 11. Human approval gates

Owner approval is required for changed weights, thresholds, gate semantics, selection policy or daily maximum.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R7 receives a deterministic, reproducible shortlist contract and comparison history with explicit zero, pending and degraded states.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Validate scoring rules |
| 1–2 h | Exercise commercial gates |
| 2–3 h | Resolve aliases and changes |
| 3–4 h | Compare three modes |
| 4–5 h | Replay decisions and boundaries |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`src/selection/rules`, `src/selection/gates`, `src/selection/ranking`, `src/selection/history`, `db/migrations`, `tests/selection`.

These are forecasts. Reconcile with the actual repository before editing.
