# Roadmap 8 — Dashboard and owner workflows

**Not started** · Depends on [R7](./ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) · Next [R9](./ROADMAP-09-PRODUCTION-READINESS.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The founder can inspect the morning decision, follow every claim to evidence, compare alternatives and safely operate the system without direct database access.

## 2. Preconditions and dependencies

R7 accepted. Inventory existing route responses, real status codes, owner auth, accessible design primitives and published projections. Reconcile any contract mismatch before adding controls.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [PRODUCT_BRIEF](../PRODUCT_BRIEF.md), [SYSTEM_ARCHITECTURE](../SYSTEM_ARCHITECTURE.md), [OPPORTUNITY_EVALUATION](../OPPORTUNITY_EVALUATION.md), [SCHEDULING_AND_PUBLICATION](../SCHEDULING_AND_PUBLICATION.md), [AGENT_WORKFLOWS](../AGENT_WORKFLOWS.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Private responsive pages and actions for today's report, history, discovery, problems, pipeline, market and financial research, distribution, Reality Check Lab, sources, operations and settings.

## 4. Out of scope

No fabricated metrics, unapproved connectors, new agent stages, scoring changes or automatic notifications.

## 5. Components and contracts

Use the authenticated reads and commands from architecture. Distinguish historical projection from current candidate, ranking preview from active mode, source status from verification, owner note from evaluator verdict and secret reference from credential.

## 6. Ordered tasks

1. Map each route to a real backend query or authorized mutation. Build keyboard navigation, consistent hierarchy, loading, empty, stale, blocked, denied, retry and failure states.
2. Build Today's Beacon, history and detail. Display evidence freshness, coverage, mode, scores, comparisons, rejected reasons, risk, material delta and next action. Link safe originals.
3. Connect discovery filters, stable pagination, cluster membership, merge/split review, pipeline save, notes and owner status. Add market, distribution and lab panels with units and validation provenance.
4. Implement source health, credential presence only, test and manual runs respecting permissions, job attempts, usage and budget controls. Explain blocked actions inline.
5. Implement mode comparison, profile and per-agent provider/model settings, database health and approved notification preferences. Validate changes server-side, show effective revision and test end-to-end flows.

## 7. Tests and commands

npm run test:unit, npm run test:integration and npm run test:e2e. Record browser traces for login, evidence, settings, degraded days, failed jobs and history. Include manual keyboard and screen-reader checks.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R8.1 | Navigate a dated report to a selected item, source, score and history after a profile change. | Original permitted links and snapshot match backend. Withdrawn evidence is visibly unavailable. Late and zero states are distinct. |
| R8.2 | Filter and paginate, inspect cluster, save a note, update status and try an obsolete revision. | Stable results and persistence after reload. Stale edit conflicts safely and no action changes score. |
| R8.3 | Inspect currency units, old price, missing valuation, calculation, acquisition milestone and technical test. | Dates, estimates and unknowns are visible. No funding as valuation or technical check as customer proof. |
| R8.4 | Try blocked source, manual retry, invalid hosted route, ranking preview, valid settings update and unauthorized API call. | Restrictions hold server-side, valid actions persist and audit, no secret appears, historical ranking unchanged. |
| R8.5 | Exercise all primary controls at 360 and 1280 CSS pixels, keyboard only, loading, failed and empty responses. | No inert actions, inaccessible focus, unintended horizontal scrolling or fake success. Fixtures stay confined to labeled tests. |

## 9. Security, privacy, cost and source policy

Sanitize all untrusted text and URLs. Prevent shared caching. Confirm consequential actions, handle authorization expiry and respect owner-specific data. Disable and explain forbidden operations.

## 10. Risks and unresolved questions

A projection may omit required fields. Document the smallest contract correction and regression test. Show empty states when live data is unavailable. Never seed the production dashboard.

## 11. Human approval gates

Obtain approval before broadening permissions, changing ranking rules or introducing external analytics. Saving preferences cannot buy or activate a provider.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R9 receives a complete control inventory, real service-backed workflows, reproducible user journeys, explicit degraded states and known defects.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Map API and navigation |
| 1–2 h | Build report-to-evidence path |
| 2–3 h | Connect pipeline and research |
| 3–4 h | Expose safe controls |
| 4–5 h | Run accessibility and browser checks |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`src/app`, `src/components`, `src/views`, `src/owner`, `src/app/api`, `tests/components`, `tests/e2e`, `tests/accessibility`.

These are forecasts. Reconcile with the actual repository before editing.
