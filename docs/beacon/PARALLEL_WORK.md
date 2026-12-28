# Beacon parallel work plan

Start here with [status](STATUS.md), [roadmaps](ROADMAP_INDEX.md) and your own handoff. The original shared baseline was `a37fad5`. The [individual assignments](#individual-assignments-through-r9) below cover all 36 remaining acceptance checks. They describe future work. They grant no runtime access or approval to advance a stage.

| Person | Owns | Last published checkpoint reviewed on 28 December 2026 | Where to resume |
| --- | --- | --- | --- |
| A · Sanjay | Problem analysis, business decisions, owner experience and integration | `feat/Sanjay` at `ad1e32e` includes A1–A6 offline | [Sanjay's handoff](HANDOFF_SANJAY.md) for A3/A4 improvements and integration |
| B · Friend | Source access, model and research adapters, worker operations and recovery | `feat/beacon-platform` at `4a9d473` reports B1–B3 offline | [B4 bounded execution](DEVELOPER_B_PLAN.md#b4) and B’s own branch copy of `docs/beacon/HANDOFF_FRIEND.md` |

## What we are building

Beacon helps one founder decide which customer problem deserves investigation. It checks permitted sources hourly subject to each source's cadence. The planned 10 AM Asia/Kolkata brief contains zero to five distinct, qualified opportunities with traceable evidence, objections and a concrete next test. All three rankings require independent firsthand accounts on two permitted platforms and credible buyer spend or purchase intent. A YC request can start research but contributes no demand vote. Keep repeated incidents, technical checks and actual customer validation distinct.

## What can run now

R1 is accepted. R2.1–R2.4 passed locally. R2.5 is open. Seven sources are registered. On the A branch the Stack Exchange transport stores IDs, links and dates. Those fields cannot support extraction of a customer's complaint. B’s GitHub adapter is separate and still needs integration and access review. R3 needs permitted text and processing rights, a verified inference and embedding route, and pgvector. The previously tested database image lacked pgvector.

While credentials are deferred, separately requested offline tasks may use synthetic data and injected fakes only. A can test B3’s proposal example against A2/A3, compare B1/B2 outputs with A1/A4 and prepare joint fixtures while B works through B4–B6. Run joint tests once explicitly requested and both sides are available. Keep offline preparation out of runtime entry points, real data, live jobs and migrations. A general request to implement R3 still requires R2 acceptance. Stop after the requested assignment.

**A placeholder set to true is unverified.** No such change was visible in the shared baseline. On a different checkout, inspect the local diff and trace the flag before launching anything. If it grants real access, labels fixtures live or bypasses checks, leave that runtime stopped and report it. Keep simulated approvals inside tests with injected fakes. Never enter fabricated grants in PostgreSQL. No key, model choice, test result or flag authorizes collection, retention, AI processing, transfer or spending.

## Division of the remaining work

Read each stage's section 8 before starting. The handoff column defines the seam to test together. Timing follows the [roadmap index](ROADMAP_INDEX.md). Within a requested stage, agree the example inputs and outputs first, then each side tests against synthetic examples until both implementations are present.

| Stage | A · Sanjay | B · Friend | Joint check before acceptance |
| --- | --- | --- | --- |
| [R2.5](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | Review redacted before/after counts, gaps, checkpoints and restart evidence | Own source verification, any approved configuration, collection, replay and worker restart | Reconcile real IDs, timestamps and deduplicated counts for at least one permitted platform and every available approved initial connector |
| [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | Normalize, classify and extract problems, count incidents, cluster, merge/split and form candidates. Own labeled evaluation | Validate per-agent routes, inference and embeddings, vector storage, retrieval and withdrawal processing | Trace a permitted span through a cluster to a candidate. Test withdrawal, duplicate and false-merge cases |
| [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | Resolve companies and alternatives, interpret pricing, calculate TAM/SAM/SOM and assess conflicting claims | Build permitted search, reference and finance adapters, dated observations, freshness and cache controls | Reproduce one research record and its calculations from dated primary evidence |
| [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | Assess buyer, economics, distribution, MVP requirements and validation labels | Implement isolated technical checks and separate skeptic execution with independent context | A failed critical check or objection blocks the case. A technical pass never grants a customer label |
| [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Own gates, score arithmetic, ranking modes, canonical identity, material changes and reasons | Own immutable input and decision storage, version replay and independent regression cases | Replay the same results, including pending, rejected, unchanged and empty outcomes |
| [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | Define report content, selection comparison, coverage and historical read views | Harden the existing scheduler, freeze, release transaction, recovery, outbox and delivery | Race retries at 10 AM IST. Distinguish poor coverage from a completed empty review. Preserve reports on delivery failure |
| [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | Build all dashboard pages, owner controls, accessibility and browser journeys | Supply authenticated backend operations for sources, runs and settings, plus integration tests | Walk report to original evidence, compare history and verify denied actions server-side |
| [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | Own end-to-end acceptance, UX, release checklist and decision record | Own security, capacity, budgets, queue recovery, backups, restore and operations runbooks | Separate synthetic success from live coverage. Require two usable demand platforms for full coverage. Deployment needs separate approval |

## Individual assignments through R9

Each row pairs independently assignable tasks with one required demonstration from the roadmap’s section 8. Task numbers are work IDs, distinct from requirement IDs and blocker codes. A7–A42 and B7–B42 cover integration and the remaining roadmaps. Keep A1–A6 and B1–B6 as offline preparation. A later numbered task can reuse earlier work after verifying it. Avoid rebuilding working modules.

### How to take one task

1. Pick a single ID in the authorized stage. Read its linked roadmap, especially prerequisites, ordered tasks, acceptance and approval gates. Start each stage only after its predecessor is accepted and the owner requests it. The row numbers track acceptance coverage. Use the sequencing notes to determine execution order.
2. Agree on an example input, output, version, error states and revocation behavior in the two handoffs. A owns shared definitions after agreement. Each developer may build against private fixtures while the other implements their side. Coordinate changes to a common file with its [designated writer](#code-and-contract-ownership).
3. Each developer runs focused tests and [common checks](TESTING.md), records actual results in their own handoff and stops. The joint check waits for both deliverables. A reviews B’s changes, combines evidence when asked and updates the six central records. Keep unverified or blocked checks open. Never treat a completed row as permission to begin the next one.

**Prompt for one assignment** — replace the bracketed values before sending it to the appropriate agent.

> Work on Beacon as Developer [A or B]. I request only [task ID] for [requirement ID] from `docs/beacon/PARALLEL_WORK.md`. Read the latest agreed plan, both branch handoffs, local AGENTS.md, the engineering contract, required planning documents and linked roadmap. Check Git state, prerequisites and approvals. Summarize scope and tests first. Work only in my assigned paths and preserve the other developer’s files. If a dependency is missing, document it and the independent checks still possible within scope. Run applicable verification and update my handoff with the proposed contract, results, limits and next step. Stop after this assignment. No merge, commit, push, provider activation, spending, external send or deployment.

B can read the latest published plan with `git fetch origin feat/Sanjay:refs/remotes/origin/feat/Sanjay` followed by `git show origin/feat/Sanjay:docs/beacon/PARALLEL_WORK.md`. A can inspect the published platform handoff using the corresponding `feat/beacon-platform` ref. Record the reviewed SHA. Keep local progress in the writer’s own checkout.

### R2 · [live source evidence](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md)

**Blocked on scoped authorization.** A7 can prepare the reconciliation checklist independently. B7 requires the [live procedure](ROADMAP-02-EVIDENCE.md) and operator-approved scope before collection. Review the separate GitHub adapter changes against the registry and policy first.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R2.5 | **A7** Compare redacted checkpoints, source IDs, time windows and coverage gaps. Reconcile counts and flag duplicate effects | **B7** Verify current rights per source and field. Run approved collection, replay and restart. Supply redacted counts, timestamps and cursor evidence | At least one permitted platform and every available approved connector collect real references without duplicates. No grant or no proof keeps R2 open |

### R3 · [problem intelligence](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md)

**After R2.** Confirm approved text, processing and transfer rights, model capability and pgvector first. Start A8/A9 alongside B11’s provider work. B8–B10 own the storage path. Combine A10/B10 after agreeing on revision IDs and vector space. Finish with A12/B12. Offline B1–B6 remain useful evidence for individual components.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R3.1 | **A8** Freeze independent labels and integrate normalization, classification, exact spans and abstention | **B8** Supply permission-checked revision reads and schema-validated inference results with route lineage | Trace accepted fields through markup to authorized originals. Test negation, missing actors and hostile text |
| R3.2 | **A9** Apply incident, contributor and original-platform rules to reviewed accounts and strategic seeds | **B9** Persist lawful provenance, duplicate edges and withdrawal state. Replay cross-posts idempotently | Repeated authors or events never add a buyer. Independent incidents can count. YC contributes zero |
| R3.3 | **A10** Review contextual matches, preserve aliases and test merge/split history on labeled pairs | **B10** Verify pgvector and migrations. Persist versioned vectors and assignments. Retrieve exact same-space neighbors with current rights | One current assignment after replay. Required links, conflicts, uncertainty and historical edges have measured evidence |
| R3.4 | **A11** Verify extraction proposal compatibility, missing fields and pending behavior for each route | **B11** Integrate explicit inference and embedding assignments, validated adapters, budgets, timeouts and bounded attempts | Exercise local, hosted and hybrid routes, denial, missing credentials, expiry, version and dimension mismatch. No forbidden transfer or fallback |
| R3.5 | **A12** Trace candidate revisions to supporting evidence. Remeasure by language and route and retire affected drafts | **B12** Propagate withdrawals to persistent derivatives, caches, in-flight jobs and recomputation. Verify stale reads fail | Run one authorized record with a configured model, remove a controlled copy, block reuse and enqueue dependent work once |

### R4 · [market research](roadmaps/ROADMAP-04-MARKET-RESEARCH.md)

**After R3.** Agree on claim IDs, dates, units, freshness and permissions in A14/B14 before integrating adapters. A13, A15 and A16 can use dated fixtures while B13, B15 and B16 implement permitted inputs. Missing publisher, search or market rights stay explicit.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R4.1 | **A13** Resolve company and product identities, direct and indirect rivals, open-source and manual alternatives. Compare tier, geography and period | **B13** Provide approved search, pagination and reference retrieval with destination, quota and access checks | Distinguish similar issuers and multiple prices. Empty search means incomplete coverage |
| R4.2 | **A14** Define claim types, confidence reasons and conflict handling. Keep unverified facts out of conclusions | **B14** Store cited revisions and retrieval history. Enforce cache rights, expiry, refresh and removal on read | Reject uncited, changed, stale and revoked claims. Preserve lawful history and invalidate descendants |
| R4.3 | **A15** Resolve listing identity and distinguish market cap, funding, disclosed valuation and unknown values | **B15** Supply licensed observations with exchange, ticker, currency, market time, delay, retrieval and license | Replay delayed and stale quotes. Private funding never becomes a valuation |
| R4.4 | **A16** Calculate bottom-up TAM, SAM and SOM with low/base/high scenarios, capacity, conversion and horizon | **B16** Store dated inputs, FX provenance and immutable calculation dependencies. Expose missing data | Reproduce 1,200,000 / 240,000 / 4,800 from the 120-unit fixture. Reject missing counts, invalid rates and incompatible currencies |
| R4.5 | **A17** Assemble one competitor dossier with counterevidence, assumptions and reproducible calculations | **B17** Capture permitted primary evidence, replay refresh and test cancellation of stale dependent work | Reconstruct one real record end to end. Mark simulated adapters and unavailable data separately |

### R5 · [commercial checks](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md)

**After R4.** A18–A20 build the case while B18–B20 preserve reviewed inputs. Prepare B21 isolation independently. A22/B22 consume the evidence bundle without sharing the advocate’s verdict. External tests and outreach need separate approval.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R5.1 | **A18** Identify user, buyer, payer, approver and workaround. Separate measured spend, stated budget and assumptions | **B18** Persist the buyer evidence links, context, revision and verification state with expiry | Vendor price and praise fail. Buyer budget and workaround purchase retain distinct labels |
| R5.2 | **A19** Compute contribution, margin, break-even, CAC and LTV ranges in compatible periods | **B19** Validate and store dated scenario inputs and replay independently from saved revisions | Price 100, unit cost 40 and fixed cost 601 give contribution 60 and break-even 11. Unknown churn stays unknown |
| R5.3 | **A20** Define the first segment, alternate channels, milestones, skills, time, capital and launch dependencies | **B20** Track channel permissions, resource evidence and blocked dependencies without contacting anyone | Explain paths to 10, 100 and 1,000 buyers. A restricted channel is unusable. Missing skills stay unknown |
| R5.4 | **A21** Define technical success criteria and separate technical, interview, pilot and payment evidence | **B21** Execute fixed reviewed templates only in approved isolation. Capture limits, input digest, timeout, denial and outcome | A safe run earns only its technical label. Unsupported customer claims and denied network requests fail |
| R5.5 | **A22** Evaluate objections, refutation tests and unresolved commercial or feasibility risks | **B22** Run and persist a separate skeptical review with independent context, evidence access and trace | An invalidated critical dependency blocks or rejects. Missing or stale challenge cannot pass |

### R6 · [selection engine](roadmaps/ROADMAP-06-SELECTION-ENGINE.md)

**After R5.** Confirm [evaluation policy](OPPORTUNITY_EVALUATION.md), approved rubric versions and profile availability first. Establish A23/B23, then gates and identity before ordering. Use identical frozen inputs for B’s independent replay. Do not change thresholds to make a fixture pass.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R6.1 | **A23** Implement exact commercial and confidence arithmetic with explicit missingness | **B23** Store immutable rubric and grade versions. Enforce valid totals and snapshot references | Uniform grades of 3 give 75. Reject 99/101 totals. Compare exact 70/65 and a quarter point below |
| R6.2 | **A24** Apply every mandatory gate before ranking. Explain rejected and pending outcomes | **B24** Snapshot evidence, approvals and skeptical review. Replay missing and expired inputs independently | One platform, syndicated copies, YC substitution, absent payment or failed challenge fail in all modes |
| R6.3 | **A25** Evaluate a proven wedge in a crowded market and insufficient research in an apparently empty one | **B25** Persist market coverage, counterevidence and technical failures as replayable cases | Competition alone never rejects. Empty search gives no bonus. Feasibility remains mandatory |
| R6.4 | **A26** Rank one eligible pool in Overall, Balanced and Personalized modes with deterministic ties | **B26** Freeze profile, mode and eligible inputs with immutable ranking output. Verify independent replay | Test 12 eligible candidates, ties, profile changes and zero eligible. Return zero to five distinct IDs |
| R6.5 | **A27** Resolve aliases and compare with prior publication. Explain material changes and one next action | **B27** Store the decision ledger, canonical IDs and history links. Replay after alias changes | Cosmetic repeats stay out. A material buyer change shows its cause and exact delta. Replay all outcome states |

### R7 · [operations and publication](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md)

**After R6.** Agree on the [daily timeline](SCHEDULING_AND_PUBLICATION.md), coverage states and immutable snapshot before wiring the transaction. Build A28/A30 alongside B28/B30. Integrate A29/B29 before recovery drills. B32 uses simulated delivery until separately approved.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R7.1 | **A28** Define report date, eligible cutoff and coverage inputs. Verify displayed timestamps | **B28** Reconcile hourly due keys, 08:30 refresh, 09:45 freeze and 10:00 Asia/Kolkata release with an injected clock | Cross local midnight, overlapping polls and 09:59:59. No early release. Exactly one scheduled report at 04:30 UTC in the fixture |
| R7.2 | **A29** Render and validate a frozen report with citations, score details, caveats, risks, comparisons and next action | **B29** Recheck rights and gates under a date lock. Commit snapshots, ranks, history and outbox atomically | Race two workers and crash before and after commit. One complete version and one set of delivery intents |
| R7.3 | **A30** Distinguish healthy zero, insufficient coverage, failed review and excluded late evidence | **B30** Preserve per-source coverage, cutoff inputs and last eligibility check. Isolate release capacity from backlog | Revoke proof and submit late research. No incomplete candidate enters the shortlist. New facts wait for the next cutoff |
| R7.4 | **A31** Build private history and authorized correction views with immutable original mode, score and lateness | **B31** Recover by date, reclaim work and redact withdrawn references without reconstructing past inputs | Restart at 11:20 IST and after missed dates. Preserve actual release time and mark unrecoverable dates missed |
| R7.5 | **A32** Keep reports readable and present delivery state separately | **B32** Simulate disabled channels, transient and permanent failures, ambiguous receipts and safe retries | No send when disabled. An ambiguous receipt waits for reconciliation. Every published report survives |

### R8 · [dashboard and owner workflows](roadmaps/ROADMAP-08-DASHBOARD.md)

**After R7.** Inventory each screen’s query, mutation, denial and empty state. A owns page components, product routes and browser tests. B owns storage, operational routes and platform integration tests. Stage B36’s contracts early so A can build against them. End with the complete browser journey.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R8.1 | **A33** Build Today’s Beacon, dated history and evidence drill-down with coverage, score, ranking and change explanations | **B33** Provide private snapshot queries, provenance and withdrawal filtering with owner checks | Navigate from report to evidence after profile changes. Match original scores. Distinguish unavailable, late and healthy zero states |
| R8.2 | **A34** Implement discovery filters, pagination, cluster review, pipeline saves, notes and status edits | **B34** Supply stable cursors, revision checks, transactional mutation storage and audit history | Reload saved work, reject stale edits, review merge/split membership and prove notes cannot change scores |
| R8.3 | **A35** Build market, finance, distribution and Reality Check Lab panels with units, dates, assumptions and validation labels | **B35** Provide permitted historical observations, calculation lineage, freshness and test result queries | Show old prices and unknown valuations honestly. No funding as valuation or technical success as customer proof |
| R8.4 | **A36** Build source health, runs, usage, budgets, profile, mode preview, model routes and notification settings | **B36** Enforce owner-only source/run/settings APIs, cadence, route validation, audit and secret redaction. Expose health and effective config revision | Deny unauthorized actions and invalid transfers. Valid changes survive reload. Preview leaves stored rankings unchanged |
| R8.5 | **A37** Test every primary control at 360 and 1280 CSS pixels with keyboard, loading, empty and failure states | **B37** Exercise denied, stale, unavailable, retry and error responses against real local handlers | No inert actions, inaccessible focus, unintended scrolling, fake successes or leaked secrets |

### R9 · [production readiness](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md)

**After R8.** Obtain agreed workload, recovery objectives and an isolated target before drills. A owns release records and UX sign-off. B supplies measured operational evidence and runbook contributions through the handoff. A42/B42 depend on all earlier checks. Production changes, real sends and deployment require separate approval.

| Gate | Sanjay | Friend | Joint evidence |
| --- | --- | --- | --- |
| R9.1 | **A38** Reproduce clean setup and review CI, artifacts, licensing, dependency and release checklist | **B38** Verify least-privilege runtime config, migrations, image pinning, secret checks and both process starts | Record exact revisions and successful builds. Any unresolved critical or high issue blocks release |
| R9.2 | **A39** Verify private browser journeys, malicious content handling and redaction from historical views | **B39** Audit connector permissions, processor isolation, denied destinations and withdrawal across all derivatives | Rehearse denial, revocation and removal. Trace affected caches, projections and restored data with no unauthorized disclosure |
| R9.3 | **A40** Measure report read latency, owner-visible degradation and publication accuracy under the agreed load | **B40** Race final reservations, unknown costs, duplicates and worker failures. Measure backlog, retries, resource peaks and alerts | Meet agreed healthy targets, demonstrate overload recovery and prove no overspend or retry loop |
| R9.4 | **A41** Compare pre-restore report checksums, permitted history and deleted evidence against recovered results | **B41** Restore encrypted backup and WAL offline. Reapply deletion records, reconcile cursors, audit, leases and delivery intents before egress | Record measured data loss and recovery time against approved RPO/RTO. No deleted content or duplicate effects return |
| R9.5 | **A42** Trace positive, rejected and empty owner journeys. Consolidate the full validation matrix and release recommendation | **B42** Deliver startup, rollback and recovery runbooks, measured limits and separate evidence of live coverage and actual release outcome | Trace ingestion to browser history. Fewer than two authorized demand platforms blocks full coverage. Fixture-only positives stay labeled. Record ready or blocked with owner sign-off and stop before deployment |

**End of plan.** The operator decides whether to deploy. Keep unresolved permissions, costs, capacity, validation and recovery issues visible even when all local test suites pass.

## Code and contract ownership

These are proposed locations for new code. Reuse existing patterns. No directories or scripts are implied to exist. Agree transfers in the handoffs before touching a file owned by the other person.

| Writer | Exclusive paths once the relevant stage is requested |
| --- | --- |
| A | `src/intelligence/`, `src/clusters/`, `src/market/`, `src/finance/`, `src/commercial/`, `src/distribution/`, `src/selection/`, `src/publication/`, `src/app/` except B routes below, `src/components/`, `src/views/`, `src/owner/`, `tests/browser/`, `tests/unit/product/`, `tests/integration/product/`, `HANDOFF_SANJAY.md` |
| B | `src/sources/`, `src/providers/`, `src/research/`, `src/feasibility/`, `src/challenge/`, `src/storage/`, `src/delivery/`, `src/app/api/{sources,runs,settings}/`, `workers/`, `scripts/`, `db/migrations/`, `tests/unit/platform/`, `tests/integration/platform/`, `HANDOFF_FRIEND.md` |
| A as integrator | Shared contracts, package and lockfile, environment example, shared config, test helpers, central planning and acceptance records, any unassigned paths. B supplies requested changes in B's handoff. Agree a temporary single writer for any exception |

- **Contract first.** The producer proposes a small versioned example including evidence IDs, unknown/error states and withdrawal behavior in their own handoff. The consumer records agreement or an incompatibility in theirs. A publishes the shared definition once agreed. Keep private types local until then. No cross-branch imports or parallel edits to a shared type.
- **A1/B1 integration example.** Use synthetic revision `rev-demo-01`. B validates a route and returns an embedding keyed by the input revision and embedding space, or an explicit blocked outcome. A counts incidents from reviewed provenance alone. A vector match never adds an independent buyer. Test the combined flow later with a second copy of the same incident and a withdrawn revision. Neither first task needs a shared runtime schema.
- **Database.** B serializes append-only migrations from the latest integrated number. A provides required fields, constraints, read/write roles and transaction boundaries. Never modify 001–003 or independently assign the next number. Test clean install, upgrade and repeat before integration. The migration ledger checks sorted filenames and checksums.

## Separate working environments

1. Start from the same code and plan revision in two separate clones or worktrees. Use different branches, for example `feat/Sanjay` and `feat/beacon-platform`. A branch alone does not isolate files in the same folder. Inspect `git status --short --branch` and `git rev-parse --short HEAD`. Preserve pre-existing changes. Do not reset a checkout to the baseline.
2. Each developer uses Node 24 and npm 11 with their own dependencies. On a fresh clone use `npm ci`. Run the first assignments with Vitest and synthetic inputs. No web server, worker, Docker, source keys, model downloads or owner credentials are needed for those tests.
3. On separate machines with separate local Docker engines, follow [local setup](../../README.md#9-local-development-and-configuration) independently when runtime work is needed. Provision only a fresh environment. Existing local installations keep their files and apply pending migrations before restarting. Never share `.local/`, environment files, database URLs, cookies, provider keys, Docker storage, `node_modules/`, `.next/` or build outputs. Clear inherited database and provider overrides before running local commands.
4. On one machine, the current setup reserves container `beacon_dev` and web origin `http://127.0.0.1:3000`. Separate folders still collide on these resources. Leave the existing dev stack to its owner. Use the repository's disposable test databases for the other checkout. For two persistent stacks use separate VMs with independent local Docker engines and network namespaces. Never point a second worker at the first database. Changing the web port alone is insufficient.
5. Keep credentials out of chat, commits, patches and logs. B coordinates future keys with the operator through private local configuration only after approval. The existing narrow Stack Exchange path uses unauthenticated requests. Adding a key alone will not close R2.5.

## Handoff and integration routine

- At the start read both handoffs at the latest available shared revision. Record the task ID, base, paths and current blocker in your own file. Treat absence of the other branch's changes as unknown progress.
- At the end of each window update only your own handoff with the fields below. Include proposed updates to status, decisions, blockers, index, active roadmap and validation. A consolidates both records into those six central documents during integration. B retains a separate record so both agents can work without overwriting progress. A records only evidence actually received.
- Exchange the handoffs with the corresponding changes using the team's authorized Git workflow or reviewed local patches. Files on one machine do not synchronize automatically. Do not commit, push, merge, message anyone or deploy without explicit approval. Compare changed paths before combining and resolve overlaps with the named writer.
- Test each assignment separately. At integration run both sets together, then applicable [common checks](TESTING.md) on the combined revision. Record local, synthetic, live, blocked and unrun results separately. Keep shared code compatible until both consumers migrate.
- B resumes [live verification](ROADMAP-02-EVIDENCE.md#activation-and-live-verification) only after scoped authorization. The diagnostic reads database state. Real worker collection, replay and restart still need separate evidence. A reviews that evidence before reporting R2 complete. No automatic advancement or reduction in acceptance requirements.
