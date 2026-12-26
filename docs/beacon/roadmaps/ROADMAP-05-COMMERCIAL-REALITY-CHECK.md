# Roadmap 5 — Commercial intelligence and Reality Check Lab

**Not started** · Depends on [R4](./ROADMAP-04-MARKET-RESEARCH.md) · Next [R6](./ROADMAP-06-SELECTION-ENGINE.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The founder can see who might pay, what delivery costs, how to acquire customers and which technical or business assumptions could break the case.

## 2. Preconditions and dependencies

R4 accepted. Gather the cited research revision, buyer evidence and remaining unknowns. Approve any isolated test environment before enabling technical execution.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [OPPORTUNITY_EVALUATION](../OPPORTUNITY_EVALUATION.md), [AGENT_WORKFLOWS](../AGENT_WORKFLOWS.md), [SECURITY_COST_RELIABILITY](../SECURITY_COST_RELIABILITY.md), [DATA_MODEL](../DATA_MODEL.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Buyer and payment assessment, unit economics, distribution, bootstrap and personal requirements, feasibility, bounded technical checks, human validation provenance and independent challenge.

## 4. Out of scope

No automatic outreach, purchases, account creation, arbitrary prototype generation, ranking or publication.

## 5. Components and contracts

Assessment binds revision, payer and job, spend or intent evidence IDs, economics inputs, channel milestones, MVP dependencies, experiment records and validation states. Challenge binds an independent run ID, evidence set, objections, severity, resolution and verdict.

## 6. Ordered tasks

1. Identify user, economic buyer, payer, approver and current workaround. Separate measured purchase, explicit intent, assumed willingness and unknown. Validate statement context.
2. Implement period-aware calculations for cost, margin, break-even, CAC and LTV with scenario ranges. Label observed inputs separately.
3. Map a reachable first segment, sales motion, channel permissions, barriers and 10/100/1,000 acquisition milestones. Record team, capital, hours, skills and minimum launch dependencies.
4. Create validation evidence records. Execute only fixed authorized checks within limits. Record inputs, environment, outcome, time, logs digest and failures. Keep human evidence separately sourced.
5. Run a separate skeptic against the evidence, testing incumbent response, distribution, financial sensitivity and access. Persist contrary facts and unresolved blockers without changing upstream evidence.

## 7. Tests and commands

npm run test:unit, npm run test:integration and npm run test:isolation. Review a candidate dossier with a countercase, blocked dependency, calculations and recorded evidence for every positive validation label.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R5.1 | Compare a vendor price, generic praise, explicit buyer budget and observed payment for a workaround. | Only the latter two can support payment. Intent, actual spend and sales of the proposed product remain distinct. |
| R5.2 | Test price 100, unit cost 40 and fixed cost 601 in one period, then zero, negative and mixed inputs. | Contribution 60, break-even 11 units. Undefined CAC or churn stays unknown. No false precision. |
| R5.3 | Inspect a fixture with one restricted partner channel and an alternate sales route. | All three milestones have assumptions, permissions and risks. Missing skills or resources remain unknown. |
| R5.4 | Run a safe fixture, timeout, denied network request and unsupported interview claim. | Only observed tests gain technical labels. No customer label without actual evidence. Denied access is observable. |
| R5.5 | Withhold the advocate verdict and present a counterexample invalidating a critical dependency. | Reviewer has separate context and trace. Fatal objection rejects or blocks the candidate. Missing review cannot pass. |

## 9. Security, privacy, cost and source policy

Sandbox or refuse. No source-controlled executable input, personal outreach or direct external tools. Limit reviewer calls independently and apply the candidate cap across both analyses.

## 10. Risks and unresolved questions

A real technical check may require credentials. A second model may share biases. Record shared provider and unresolved assumptions. Never turn unavailable checks into successes.

## 11. Human approval gates

Any external effect, test against a real service, sensitive evidence import or paid reviewer needs explicit authorization.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R6 receives immutable commercial, feasibility and distribution inputs, validation artifacts, disconfirming evidence, separate reviewer status and explicit unknowns.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Identify payer and evidence |
| 1–2 h | Model economic scenarios |
| 2–3 h | Analyze channels and constraints |
| 3–4 h | Exercise isolation and labels |
| 4–5 h | Challenge and inspect dossier |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`src/commercial`, `src/distribution`, `src/feasibility`, `src/challenge`, `workers/assessment`, `db/migrations`, `tests/commercial`, `tests/isolation`.

These are forecasts. Reconcile with the actual repository before editing.
