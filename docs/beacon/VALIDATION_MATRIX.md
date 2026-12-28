# Requirement and evidence matrix

[Requirements](PRODUCT_REQUIREMENTS.md) · [Command contracts](TESTING.md) · [Current status](STATUS.md)

One row per requirement. Each linked roadmap section 8 defines the exercise and the pass condition. The [R1 evidence record](ROADMAP-01-EVIDENCE.md) covers the 2026-12-27 clean setup and regression checks. The [R2 evidence record](ROADMAP-02-EVIDENCE.md) gives the combined 28 passing local tests and the separate live blocker. R3–R9 remain planned. Record actual evidence with run date, revision, exact command, environment, fixture or live scope, observed result, log or artifact reference and remaining limitation. Mark pass, fail, blocked or not run. A blocked live test stays blocked even if its simulation passes.

| ID | Owner | Acceptance evidence required | Result |
| --- | --- | --- | --- |
| R1.1 | [R1](roadmaps/ROADMAP-01-FOUNDATION.md) | Both processes start with valid config. Each invalid case fails safely with field name only. No fallback store. | Passed locally |
| R1.2 | [R1](roadmaps/ROADMAP-01-FOUNDATION.md) | Second apply is a no-op, drift blocks readiness, marker survives and failed transaction leaves no partial row. | Passed locally |
| R1.3 | [R1](roadmaps/ROADMAP-01-FOUNDATION.md) | Denied requests make no change. Authorized request succeeds. Old cookie is rejected and audit contains no secret. | Passed locally |
| R1.4 | [R1](roadmaps/ROADMAP-01-FOUNDATION.md) | One committed effect, traceable attempts and truthful stale heartbeat or database 503. Liveness remains separate. | Passed locally |
| R1.5 | [R1](roadmaps/ROADMAP-01-FOUNDATION.md) | Web and worker builds pass, logs omit canaries and paid request is denied before dispatch. | Passed locally |
| R2.1 | [R2](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | Seven entries only. Permission, configuration and disabled states are distinguishable. Blocked requests make zero network calls. | Passed locally |
| R2.2 | [R2](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | Daily scope runs once at most, reset time is honored, healthy scope progresses and duplicate tick has no duplicate effect. | Passed locally |
| R2.3 | [R2](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | One native item per identity, distinct genuine revisions, no skipped item and identical completed checkpoint after replay. | Passed locally |
| R2.4 | [R2](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | Access is blocked, relevant content purged, no unsupported claim survives and permanent gaps are visible. | Passed locally |
| R2.5 | [R2](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | At least one real permitted platform and every available approved initial connector demonstrate collection. No duplicate rows. With none, this gate stays blocked. | Blocked by source authorization |
| R3.1 | [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | Every accepted statement resolves to an allowed source span. Missing actors stay unknown. Injection cannot invoke a tool. | Not run |
| R3.2 | [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | Repeated evidence never creates a second independent account. A distinct verified incident can. Strategic inputs add zero demand. | Not run |
| R3.3 | [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | Required pairs group, prohibited pairs stay separate, historical edges survive and repeat runs have one current assignment. Report held-out counts and errors. | Not run |
| R3.4 | [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | No forbidden transfer or mixed vector space. Invalid results are rejected, attempts bounded and affected work pending. | Not run |
| R3.5 | [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | A reviewable candidate traces to its cluster and source. Removal prevents reuse and queues dependent work. Model quality evidence is labeled by route. | Not run |
| R4.1 | [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | Separate issuers remain distinct. Pricing preserves period and currency. No results never implies no competition. | Not run |
| R4.2 | [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | Unsupported claims cannot be verified. New values keep revision history and restricted material stops serving. | Not run |
| R4.3 | [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | Listing and delay are shown. Missing market data stays unavailable. Private funding never becomes market cap or valuation. | Not run |
| R4.4 | [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | TAM 1,200,000, SAM 240,000 and SOM 4,800. Reject invalid inputs and disclose assumptions and horizon. | Not run |
| R4.5 | [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | Reviewer can reconstruct one real sourced record. Simulated adapters and unavailable finance observations remain clearly identified. | Not run |
| R5.1 | [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | Only the latter two can support payment. Intent, actual spend and sales of the proposed product remain distinct. | Not run |
| R5.2 | [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | Contribution 60, break-even 11 units. Undefined CAC or churn stays unknown. No false precision. | Not run |
| R5.3 | [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | All three milestones have assumptions, permissions and risks. Missing skills or resources remain unknown. | Not run |
| R5.4 | [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | Only observed tests gain technical labels. No customer label without actual evidence. Denied access is observable. | Not run |
| R5.5 | [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | Reviewer has separate context and trace. Fatal objection rejects or blocks the candidate. Missing review cannot pass. | Not run |
| R6.1 | [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Both uniform scores equal 75. Invalid versions cannot activate. Boundary comparison uses unrounded values. | Not run |
| R6.2 | [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Each is excluded in all modes with its own reason. Two original accounts plus credible payment can clear G2 and G3 only. | Not run |
| R6.3 | [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Qualified crowded fixture can pass. No automatic reward for zero competitors and no bypass of feasibility. | Not run |
| R6.4 | [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Each view returns at most five unique IDs. Stable tie ordering, meaningful mode differences and empty result. Original remains reproducible. | Not run |
| R6.5 | [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Alias and cosmetic repeat stay out. Material update records the delta, comparison and one next action. | Not run |
| R7.1 | [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | Correct local day, no early report, one scheduled release, hourly policy unaffected. 10:00 IST maps to 04:30 UTC in the fixture. | Not run |
| R7.2 | [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | One committed version, one set of rank rows and delivery intents, no partial report or duplicated selection. | Not run |
| R7.3 | [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | Distinct outcomes and coverage. No incomplete item enters the shortlist. Later facts wait until next cutoff. | Not run |
| R7.4 | [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | Original mode and scores remain, restricted content is removed, actual lateness recorded and unrecoverable dates marked missed. | Not run |
| R7.5 | [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | Published report survives. Only safe retries occur, ambiguous sends await reconciliation and disabled channels send nothing. | Not run |
| R8.1 | [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | Original permitted links and snapshot match backend. Withdrawn evidence is visibly unavailable. Late and zero states are distinct. | Not run |
| R8.2 | [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | Stable results and persistence after reload. Stale edit conflicts safely and no action changes score. | Not run |
| R8.3 | [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | Dates, estimates and unknowns are visible. No funding as valuation or technical check as customer proof. | Not run |
| R8.4 | [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | Restrictions hold server-side, valid actions persist and audit, no secret appears, historical ranking unchanged. | Not run |
| R8.5 | [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | No inert actions, inaccessible focus, unintended horizontal scrolling or fake success. Fixtures stay confined to labeled tests. | Not run |
| R9.1 | [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | Pinned artifacts and migration checks documented. Any unresolved critical or high issue blocks release. | Not run |
| R9.2 | [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | No unauthorized disclosure, processing or unsafe side effect. Purge trace includes derivatives, history and restored data. | Not run |
| R9.3 | [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | No overspend, unapproved request or retry loop. Measured healthy publication remains within agreed target, overload alerts and recovers. | Not run |
| R9.4 | [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | Measured RPO/RTO meet approved objectives, no deleted data returns and duplicate side effects are prevented. | Not run |
| R9.5 | [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | Every requirement has evidence or an explicit blocker. No fabricated live success, open mandatory gap or unresolved critical/high issue in a ready decision. | Not run |

## Parallel work evidence

Track [A1 incident fixtures](HANDOFF_SANJAY.md) against R3.2 and [B1 routing fixtures](HANDOFF_FRIEND.md) against part of R3.4. Both are planned. Record actual commands and limitations in each handoff before consolidation. Neither exercise supplies R2.5 live proof, measured model quality or customer validation.

## Execution pack coverage

The [pack](../Beacon_Codex_Roadmap_Execution_Pack.md) section 9 contains 26 end-to-end checks. The following crosswalk preserves their original numbering.

| Pack item | Demonstration | Primary requirements |
| --- | --- | --- |
| 1 | Startup | R1.1, R1.4 |
| 2 | Database restarts | R1.2 |
| 3 | Authorized collection | R2.5 |
| 4 | Permission and limit states | R2.1, R2.2 |
| 5 | Hourly isolation | R2.2, R7.1 |
| 6 | Normalization and deduplication | R2.3, R3.2 |
| 7 | Structured problem | R3.1, R3.5 |
| 8 | Independent clusters | R3.2, R3.3 |
| 9 | Sourced competitors | R4.1, R4.5 |
| 10 | Public listing | R4.3 |
| 11 | Private disclosure | R4.3 |
| 12 | Reproducible sizing | R4.4 |
| 13 | Commercial inputs | R5.1, R5.2 |
| 14 | Distribution | R5.3 |
| 15 | Validation boundaries | R5.4 |
| 16 | Challenge veto | R5.5, R6.2 |
| 17 | Reproducible gates | R6.1, R6.2 |
| 18 | Crowded market | R6.3 |
| 19 | Zero selections | R6.4, R7.3 |
| 20 | Publication time and uniqueness | R7.1, R7.2 |
| 21 | Historical snapshots | R7.4, R8.1 |
| 22 | Notification isolation | R7.5 |
| 23 | Owner evidence path | R8.1, R8.3 |
| 24 | Security and cost | R9.2, R9.3 |
| 25 | Recovery | R9.4 |
| 26 | Evidence disclosure | R9.5 |

## Additional cross-stage regressions

- Withdraw a buyer reference after selection but before release. R2.4, R3.5, R6.2 and R7.3 must remove eligibility. Historical access must respect R7.4 and R9.2.
- Change a hosted route to one forbidden by a source or exhaust a budget during review. R3.4, R5.5, R8.4 and R9.3 must show no prohibited request, a visible hold and no automatic rerouting.
- Republish an alias, then supply material independent evidence. R6.5 and R7.2 must suppress the alias and allow at most one justified update.
- Validate owner actions and accessibility after restart with real service responses under R8.2 and R8.5. Safe failures must survive R9.1 and R9.5.
