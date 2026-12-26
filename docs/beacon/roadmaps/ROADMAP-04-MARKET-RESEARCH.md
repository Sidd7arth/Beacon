# Roadmap 4 — Market, competitor and financial intelligence

**Not started** · Depends on [R3](./ROADMAP-03-PROBLEM-INTELLIGENCE.md) · Next [R5](./ROADMAP-05-COMMERCIAL-REALITY-CHECK.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The owner can inspect alternatives, prices and market ranges, reproduce every estimate and see which facts are unavailable or stale.

## 2. Preconditions and dependencies

R3 accepted with a traceable candidate. Review retrieval, storage, display and AI permissions independently for each research destination. Obtain issuer identifiers before financial lookup.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [AGENT_WORKFLOWS](../AGENT_WORKFLOWS.md), [OPPORTUNITY_EVALUATION](../OPPORTUNITY_EVALUATION.md), [DATA_MODEL](../DATA_MODEL.md), [SOURCE_POLICY_MATRIX](../SOURCE_POLICY_MATRIX.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Search and reference adapters, entity resolution, competitor and alternative research, pricing, claim verification, listed market capitalization, dated private disclosures, market scenarios and cache expiry.

## 4. Out of scope

No autonomous general web crawl, expansion of the discovery list, invented estimates, final viability verdict or daily report.

## 5. Components and contracts

ResearchRequest binds candidate revision, question, locale, as-of time and budget. Return sourced claim revisions, unresolved questions, competing observations and next refresh. Distinguish organization, product, listing, price, public equity value, disclosure and market scenario.

## 6. Ordered tasks

1. Implement a permission and freshness check before cache reads and new lookups. Validate outbound destinations and evidence locations. Store retrieval history or lawful minimal references.
2. Resolve direct, indirect, open-source and manual alternatives. Match by domain and entity keys. Verify pricing tier, geography, billing interval and claims against primary references.
3. Join public data to a verified exchange and ticker. Preserve delay and market time. Record funding and dated private valuations as distinct disclosures. Return insufficient data on unresolved identity.
4. Build bottom-up low, base and high scenarios with explicit buyer counts, conversion, capacity, dated FX and assumptions. Reject incompatible units.
5. Demonstrate one permitted research record and a reproducible scenario. Challenge stale, missing and contradictory inputs and invalidate dependent reports in preparation.

## 7. Tests and commands

npm run test:unit and npm run test:integration. Use frozen exchange calendars and a controlled clock. Capture a redacted claim ledger, freshness decision and independently recalculated scenario.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R4.1 | Use two similar company names, multiple product tiers, a manual alternative and an empty search response. | Separate issuers remain distinct. Pricing preserves period and currency. No results never implies no competition. |
| R4.2 | Attempt an uncited fact, changed page, stale quote and revoked reference. | Unsupported claims cannot be verified. New values keep revision history and restricted material stops serving. |
| R4.3 | Use a delayed listed quote, stale exchange date, private funding round and undisclosed private valuation. | Listing and delay are shown. Missing market data stays unavailable. Private funding never becomes market cap or valuation. |
| R4.4 | Run the documented 120-unit fixture plus missing counts, conversion above one and mismatched currencies. | TAM 1,200,000, SAM 240,000 and SOM 4,800. Reject invalid inputs and disclose assumptions and horizon. |
| R4.5 | Replay a permitted source-backed competitor record to its primary citation and calculation inputs. | Reviewer can reconstruct one real sourced record. Simulated adapters and unavailable finance observations remain clearly identified. |

## 9. Security, privacy, cost and source policy

Apply URL, response and content limits. No provider cache without storage rights. Deduplicate entity queries and reserve bounded spend. A search snippet alone cannot verify a claim.

## 10. Risks and unresolved questions

Commercial data may lack acceptable archival rights, timestamps or exchange coverage. Keep corresponding observations unavailable. A missing mandatory input leaves the affected case pending.

## 11. Human approval gates

Approval required before selecting paid search or data services, transferring queries to new processors or expanding source scope.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R5 receives cited, dated research snapshots, alternatives, comparable prices, market scenarios, source rights, unknowns and refresh deadlines.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Verify research boundaries |
| 1–2 h | Resolve products and claims |
| 2–3 h | Separate financial observations |
| 3–4 h | Calculate scenarios |
| 4–5 h | Recheck lineage and freshness |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`src/research`, `src/market`, `src/finance`, `src/providers/search`, `src/providers/market`, `workers/research`, `db/migrations`, `tests/market`.

These are forecasts. Reconcile with the actual repository before editing.
