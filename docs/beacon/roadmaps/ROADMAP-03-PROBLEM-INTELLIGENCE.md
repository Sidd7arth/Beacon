# Roadmap 3 — Problem intelligence and evidence graph

**Not started** · Depends on [R2](./ROADMAP-02-SOURCE-INTELLIGENCE.md) · Next [R4](./ROADMAP-04-MARKET-RESEARCH.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The founder can follow a recurring problem back to independent accounts and identify where automatic classification or clustering is uncertain.

## 2. Preconditions and dependencies

R2 accepted. Review actual allowed source revisions and rights to process each. Verify pgvector and at least one permitted inference and embedding route for a measured run. Fixtures test contracts separately.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [AGENT_WORKFLOWS](../AGENT_WORKFLOWS.md), [DATA_MODEL](../DATA_MODEL.md), [SOURCE_POLICY_MATRIX](../SOURCE_POLICY_MATRIX.md), [SECURITY_COST_RELIABILITY](../SECURITY_COST_RELIABILITY.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Normalization, incident and contributor identity, classification, extraction, per-agent routing, embeddings, contextual clustering, merge and split, strategic seeds and reprocessing.

## 4. Out of scope

No provider activation by assumption, new discovery sources, pricing research, scoring, commercial qualification or publication.

## 5. Components and contracts

Evidence revision → normalized span map → classified signal → structured problem → membership and cluster revision → candidate or pending seed. Each derived result includes evidence IDs, confidence, missing fields, input fingerprint and route revision. Embedding space is provider, model, version, preprocessing and dimensions.

## 6. Ordered tasks

1. Build labeled positive, ambiguous, promotional, negated, duplicate, strategic, hostile and superficially similar examples. Keep calibration and evaluation cases disjoint.
2. Normalize permitted content and map extracted spans back to revisions. Collapse copies before embedding or model work. Preserve original platform, incident and uncertainty.
3. Validate local, hosted and hybrid per-stage assignments and permitted inputs. Enforce strict schemas, usage, deadlines, retry ceilings and explicit abstention. Block unsupported routes.
4. Implement exact search in one vector space, contextual match checks and reviewed ambiguous assignments. Record source-independent counts. Add audited merge, split, alias and invalidation transactions.
5. Generate candidate hypotheses separately from problem facts. Reprocess after source removal or model changes. Run the held-out evaluation and publish measured errors and limitations.

## 7. Tests and commands

npm run test:unit, npm run test:integration, npm run test:evaluation. Include labeled confusion counts, abstentions, precision and recall for the held-out set, plus the route and data permissions used.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R3.1 | Run labeled fixtures including negation, malicious prompts and missing actor. | Every accepted statement resolves to an allowed source span. Missing actors stay unknown. Injection cannot invoke a tool. |
| R3.2 | Replay one statement across two platforms, one contributor twice, then add an unrelated incident. | Repeated evidence never creates a second independent account. A distinct verified incident can. Strategic inputs add zero demand. |
| R3.3 | Evaluate matching paraphrases and conflicting jobs, merge and split, then replay an input revision. | Required pairs group, prohibited pairs stay separate, historical edges survive and repeat runs have one current assignment. Report held-out counts and errors. |
| R3.4 | Test local, hosted and hybrid routes, missing credentials, wrong dimensions, expiry, model change and timeout. | No forbidden transfer or mixed vector space. Invalid results are rejected, attempts bounded and affected work pending. |
| R3.5 | Process an authorized record with a configured model and then simulate removal on a controlled copy. | A reviewable candidate traces to its cluster and source. Removal prevents reuse and queues dependent work. Model quality evidence is labeled by route. |

## 9. Security, privacy, cost and source policy

No raw source content in prompts to unauthorized providers. Avoid identity enrichment. Require model-license and source clearance even locally. Partition embedding changes and track reprocessing cost.

## 10. Risks and unresolved questions

Insufficient lawful text, unverified identity, unsupported language or model capacity can limit measured performance. Leave auto-merge disabled where calibration is inadequate.

## 11. Human approval gates

Get approval for each external processor and charge. Reconfirm terms for derived vectors and evaluation storage. Report a missing permitted model as blocked.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R4 receives versioned problem clusters and candidate hypotheses, source and incident diversity, pending strategic leads, evidence navigation and measured uncertainty.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Label edge cases |
| 1–2 h | Map evidence and duplicates |
| 2–3 h | Validate model routes |
| 3–4 h | Exercise cluster lifecycle |
| 4–5 h | Measure and review errors |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`src/intelligence`, `src/providers`, `src/evidence`, `src/clusters`, `workers/problems`, `db/migrations`, `tests/intelligence`, `tests/evaluations`.

These are forecasts. Reconcile with the actual repository before editing.
