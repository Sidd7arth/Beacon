# BEACON — Codex Project Blueprint & 9-Roadmap Execution Pack

**Purpose:** Give Codex one durable definition of Beacon, a reviewable nine-roadmap implementation plan, and a repeatable way to execute one roadmap at a time.

**Intended coding environment:** Codex with GPT-6.3 ASTRA HIGH selected by the user. The coding model is not automatically the same thing as an API model available to Beacon at runtime.

**Operating timezone:** `Asia/Kolkata` (IST).  
**Hourly discovery target:** Every hour, subject to each connector's permitted access frequency and rate limits.  
**Daily publication target:** 10:00 AM IST.  
**Default daily selection:** Up to five opportunities, with no minimum.  
**Repository reference:** `https://github.com/Sidd7arth/Demand-Finder` — conceptual reference only; Beacon is a clean rebuild, not a blind fork.

---

# 1. How to use this pack

Do not ask Codex to implement all nine roadmaps in one run. Use this document as the project contract and execute the roadmaps in order, one bounded milestone at a time.

## Recommended setup

1. Open the Beacon project workspace in Codex. Prefer a new Beacon repository/workspace for a clean rebuild. If you intentionally use the Demand-Finder repository, Codex must preserve unrelated existing work and must not delete or overwrite the old implementation without explicit approval.
2. Add this file to the project as `docs/beacon/BEACON_CODEX_EXECUTION_PACK.md` (create the `docs/beacon` folder if necessary). If the workspace is initially empty, you can first paste the **Blueprint Prompt** below; that prompt instructs Codex to create the project documentation and copy/structure the roadmap definitions into repository-owned files.
3. Select GPT-6.3 ASTRA HIGH in Codex if that is the model available in your environment.
4. Start with the Blueprint Prompt in **Plan mode**. It is a planning-and-specification task, not an implementation task.
5. Review the proposed product outline, architecture, assumptions, external dependencies and nine roadmap files. Correct any important product decisions before approving implementation.
6. Once the blueprint is approved, tell Codex: `Implement Roadmap 1`. Use the **Reusable Execution Prompt** in this document if Codex needs a more explicit task wrapper.
7. At the end of a roadmap, review the evidence and approve the next roadmap. Do not let Codex silently skip a failed acceptance test or begin the next roadmap automatically.

## The control model

There are three layers of instructions:

- **Project contract:** What Beacon must become. Stored in `PRODUCT_BRIEF.md`, `PRODUCT_REQUIREMENTS.md`, architecture documents and this execution pack.
- **Roadmap:** The planned outcome, scope, dependencies, tasks and acceptance checks for each of the nine implementation stages. Stored as individual roadmap files.
- **Session instruction:** What Codex should do right now. Example: `Implement Roadmap 2 only.`

The roadmap is the default path, not a prison. Codex must raise a proposed plan adjustment when it discovers a real dependency, source-policy issue, architectural conflict, or better implementation sequence. It must explain the reason and impact rather than silently improvising.

## What a five-hour window means

Treat five hours as a focused work window, not a promise that every roadmap will finish in five hours. A roadmap may take more than one window, and a window may finish early. The acceptance criteria, not the clock, define completion.

At the end of each window, Codex must leave the repository in a coherent state, run the relevant checks, update `STATUS.md`, `DECISIONS.md` and `BLOCKERS.md`, and state the exact next action. Do not ask Codex to rush or weaken tests just to finish inside five hours.

---

# 2. Product definition — what Beacon is supposed to do

Beacon is an always-on startup opportunity intelligence system. It monitors authorized information sources, identifies evidence of recurring customer problems and unmet needs, researches the existing market, evaluates commercial and technical feasibility, assesses monetization and distribution, challenges its own conclusions, and publishes only qualified opportunities at 10:00 AM IST each day.

Beacon is **not** a random startup idea generator. Its primary output is a small number of evidence-backed business opportunities that merit further founder attention.

## 2.1 Core operating loop

`Discover → Normalize → Deduplicate → Extract Problems → Cluster Evidence → Research Market → Assess Economics → Test Feasibility → Assess Distribution → Red-Team → Score and Gate → Select → Publish`

Every displayed opportunity must be traceable backwards:

`Daily report → opportunity → problem cluster → evidence records → original permitted source references`

YC Requests for Startups can also create a research candidate directly, but those candidates must pass the same independent market, commercial, feasibility and evidence gates. A YC request is a strategic signal, not proof of customer demand.

## 2.2 Hourly discovery cycle

- Schedule the central discovery coordinator to run hourly.
- Each connector may poll at its own permitted cadence. Never violate source terms or rate limits merely to satisfy the hourly target.
- Fetch incremental records using cursors, timestamps or source identifiers where supported.
- Normalize, deduplicate and persist source metadata and permitted evidence.
- Classify relevant records and extract problems.
- Update existing problem clusters and opportunity candidates.
- Queue deeper research only when there is a material reason to do so.
- Record source health, execution results, timestamps, failures, rate limits and usage.
- One failing connector must not block other connectors.

## 2.3 Daily publication cycle

- Publish a report to Beacon's dashboard at 10:00 AM `Asia/Kolkata`.
- Select up to five opportunities; there is no minimum quota.
- Do not republish unchanged opportunities unless material new evidence changes the assessment.
- If no candidate passes the gates, publish a truthful no-qualified-opportunity report.
- Do not include candidates whose mandatory research is incomplete. They may appear in a separate pending/research-needed section.
- Make the publication idempotent. Restarts or retries must not create duplicate reports.
- Store historical reports and the evidence snapshot used to make each selection.
- Distinguish the scheduler trigger time from successful external notification delivery. A report should persist even if email, Telegram or Slack delivery fails.

Suggested preparation window (configurable): begin final candidate refresh before 09:00, perform shortlist research and final review before 10:00, then publish. Do not assume a fixed research duration guarantees completion. Enforce a cutoff and disclose incomplete coverage instead of fabricating a complete report.

## 2.4 Sources

Design independent, replaceable connectors for:

1. Reddit — complaints, repeated pain, alternatives, workarounds and willingness-to-pay signals.
2. X/Twitter — public discussions, unmet needs, switching intent, pricing frustrations and emerging pain.
3. Product Hunt — product feedback, launch outcomes, founder postmortems, pivots, discontinuations and failure evidence. Low launch engagement alone is not proof of business failure.
4. Y Combinator Requests for Startups — current and historical requests where permitted.
5. Hacker News — Ask HN, Show HN, founder and developer pain points.
6. GitHub — issues, discussions, feature requests and recurring workflow problems.
7. Stack Exchange — repeated questions and unresolved workflow/tooling needs.
8. Extensible future sources — Indie Hackers, app reviews, G2/Capterra, Trustpilot, public communities, feature-request boards, RSS, licensed datasets, CSV imports and user-submitted URLs.

Use authorized APIs, permitted feeds, licensed datasets or explicit user-provided imports. Before implementing a connector, verify current API terms, commercial permissions, authentication, retention, rate limits and applicable restrictions. Reddit, X and Product Hunt must not rely on access-control bypasses, session scraping or unauthorized collection. If access is unavailable, show a real `permission_required` or `not_configured` state and document the missing prerequisite. Do not label a mock connector as live.

## 2.5 Opportunity research requirements

For every serious candidate, Beacon should assess:

- The actual problem and affected customer segment.
- Independent demand evidence and source diversity.
- Existing products, direct and indirect competitors, open-source alternatives and pricing.
- Why current solutions are insufficient, if evidence supports that claim.
- Public company market capitalization for relevant listed competitors, with currency, source and timestamp.
- Private company valuations only where publicly disclosed; never invent a private-company market cap.
- TAM, SAM and SOM with transparent calculations and explicit assumptions. Prefer bottom-up sizing: realistic customer count × plausible annual revenue per customer.
- Who pays, what they pay for, pricing hypotheses, operating costs, potential margins and break-even considerations.
- Distribution channels and a credible first-customer acquisition wedge.
- Technical feasibility, data/API access, integration constraints, legal/security concerns and MVP scope.
- The difference between desk research, a technical test, a prototype test, a customer interview, a pilot and proven commercial traction.
- The strongest counterarguments and failure conditions.

Competition is not an automatic rejection. Crowded markets may be attractive when customers already spend money and a viable segment, positioning, distribution wedge or product gap exists. Optimize for the probability of building a viable business, not originality alone.

## 2.6 Scoring and selection

Use two separate, explainable scores:

**Commercial attractiveness (initial configurable weights):**

| Dimension | Weight |
|---|---:|
| Problem severity | 12 |
| Demand frequency and momentum | 10 |
| Willingness to pay | 13 |
| Existing spending and monetization | 12 |
| Market size and commercial potential | 10 |
| Distribution feasibility | 12 |
| Competitive positioning | 8 |
| Technical feasibility | 8 |
| Customer reachability | 7 |
| Scalability and margins | 8 |
| **Total** | **100** |

**Evidence confidence (0–100):** assess source independence, first-hand evidence, contributor diversity, source quality and recency, research completeness, competitor verification, financial-data reliability and technical-test coverage.

Suggested starting thresholds: commercial attractiveness >= 70 and evidence confidence >= 65, plus mandatory gate checks for a genuine problem, sufficient evidence, technical feasibility and independent red-team review. These are configurable starting values, not universal truths. The system must explain every score and must be able to select zero opportunities.

## 2.7 Runtime model distinction

GPT-6.3 ASTRA HIGH is the selected development/coding model in Codex. Do not assume that model is automatically callable by the deployed Beacon application. Beacon needs a documented runtime model provider and verified API configuration. Never invent an endpoint or credential. Keep provider/model configuration abstract and record when a requested model is unavailable as a runtime API.

## 2.8 Database and external services

The user will provide the eventual database connection. Build for PostgreSQL using a configurable `DATABASE_URL`, migrations and a clean persistence layer. Use a local PostgreSQL instance during development if external credentials are not yet available. Do not silently use in-memory persistence or claim that external persistence has been verified when it has not. Keep secrets out of source code and provide `.env.example`.

Redis/BullMQ or a justified equivalent may be used for durable background work. Do not add infrastructure without explaining why it is needed. Use a modular monolith plus separate worker process as the default unless repository evidence justifies a different design.

---

# 3. Blueprint Prompt — run this first in Plan mode

**Purpose:** Make Codex define the exact project outcome, architecture, data flows, decision records, nine roadmaps, risks and acceptance criteria before it starts building application functionality.

Paste this prompt into Codex with Plan mode enabled. Attach or make this execution pack available in the workspace.

```text
You are the principal architect and technical product lead for BEACON.
The selected coding model is GPT-6.3 ASTRA HIGH.

THIS IS A BLUEPRINT AND PLANNING TASK ONLY. DO NOT IMPLEMENT PRODUCT
FUNCTIONALITY, DO NOT SCAFFOLD THE APPLICATION, DO NOT INSTALL DEPENDENCIES,
AND DO NOT MODIFY APPLICATION CODE.

Read the complete file:
  docs/beacon/BEACON_CODEX_EXECUTION_PACK.md

If it is not at that path, locate the supplied execution pack or ask me where
it is. Also inspect the current workspace, repository instructions, manifests,
existing tests, Git status and the public conceptual reference:
  https://github.com/Sidd7arth/Demand-Finder

Treat the live workspace as the source of truth. The Demand-Finder repository is
only a conceptual reference. Beacon is a clean rebuild. Preserve existing work;
do not delete or overwrite the reference implementation.

YOUR FIRST OBJECTIVE
Produce an exact, reviewable project blueprint and nine implementation roadmaps
that can later be invoked by saying:
  "Implement Roadmap 1"
  "Implement Roadmap 2"
  ...
  "Implement Roadmap 9"

The blueprint must be specific enough that a later Codex session can execute one
roadmap without guessing what the product is, what has already been built, or
what the acceptance criteria are.

READ-ONLY DISCOVERY FIRST
1. Inspect repository structure, existing instructions, manifests, tests, and
   current Git status.
2. Identify whether this is an empty workspace, an existing application, or a
   partially built project.
3. Inspect the reference project's documented behavior where accessible, but
   do not copy code blindly.
4. Verify current official documentation and access conditions for proposed
   APIs, libraries, model providers, market-data providers and deployment
   dependencies. Record source URLs and access dates for important decisions.
5. Distinguish facts, recommendations, assumptions and unresolved decisions.

PRODUCT OUTCOME TO SPECIFY
Beacon is an always-on startup opportunity intelligence agent. It checks
configured, authorized sources on an hourly orchestration cycle (subject to each
source's own allowed cadence), stores permitted evidence in a configurable
PostgreSQL database, extracts and clusters real customer problems, researches
markets and competitors, evaluates public market capitalization where relevant,
private valuations only when disclosed, TAM/SAM/SOM, monetization, distribution,
technical feasibility and risks, independently challenges its conclusions,
and publishes up to five qualified opportunities at 10:00 AM Asia/Kolkata every
day. It may publish zero. It must never invent demand or force a daily quota.

A crowded market is not automatically disqualifying. Beacon should seek viable
commercial positions, underserved segments and credible distribution wedges.
It must distinguish research from technical tests, prototype tests, customer
validation and commercial validation. GPT-6.3 ASTRA HIGH in Codex is not
assumed to be an application runtime API.

NINE IMPLEMENTATION ROADMAPS
1. Platform foundation and engineering skeleton.
2. Source connector framework and hourly ingestion.
3. Problem intelligence: normalization, classification, extraction, clustering
   and evidence relationships.
4. Market and financial intelligence: competitors, pricing, market cap,
   private valuations where disclosed, TAM/SAM/SOM and sourced research.
5. Commercial intelligence and reality checks: monetization, unit economics,
   distribution, technical feasibility, prototype checks and red-team inputs.
6. Opportunity scoring, hard gates, ranking, deduplication and selection history.
7. Reliable 10:00 AM IST daily publication, historical reports and notification
   abstraction.
8. Complete dashboard and user workflows integrated with real backend data.
9. Production hardening, security, cost controls, recovery, observability,
   deployment readiness and end-to-end acceptance.

REQUIRED BLUEPRINT ARTIFACTS
Create or update only planning/documentation files in this task. Do not modify
application code or install packages.

At minimum create:
- AGENTS.md — concise, durable repository-wide engineering instructions.
- docs/beacon/PRODUCT_BRIEF.md — purpose, audience, product promise, workflows.
- docs/beacon/PRODUCT_REQUIREMENTS.md — functional and non-functional requirements,
  scope, non-goals and observable outcomes.
- docs/beacon/SYSTEM_ARCHITECTURE.md — proposed components, boundaries, deployment
  topology and major data flows.
- docs/beacon/AGENT_WORKFLOWS.md — specialist stages, contracts, tools, failure
  isolation, evidence requirements and when to use the high-capability model.
- docs/beacon/DATA_MODEL.md — entities, relationships, retention, idempotency,
  indexes and migration strategy.
- docs/beacon/SOURCE_POLICY_MATRIX.md — every source, access method, permission,
  commercial-use status, cadence, rate limits, data retention and blocker.
- docs/beacon/OPPORTUNITY_EVALUATION.md — scoring, evidence confidence, hard gates,
  competition treatment, commercial and technical validation definitions.
- docs/beacon/SCHEDULING_AND_PUBLICATION.md — hourly source orchestration,
  10:00 AM IST report workflow, cutoffs, timeouts, catch-up and idempotency.
- docs/beacon/SECURITY_COST_RELIABILITY.md — threat model, budgets, observability,
  backups, retries and recovery.
- docs/beacon/DECISIONS.md — architecture decision records with rationale.
- docs/beacon/BLOCKERS.md — permissions, credentials, external dependencies and
  unanswered questions. Do not invent values.
- docs/beacon/STATUS.md — initial project state and next approved action.
- docs/beacon/roadmaps/ROADMAP-01-FOUNDATION.md through
  docs/beacon/roadmaps/ROADMAP-09-PRODUCTION-READINESS.md — one detailed file per
  implementation roadmap.
- docs/beacon/ROADMAP_INDEX.md — one-page roadmap sequence, dependencies, status,
  gates and recommended execution order.
- docs/beacon/VALIDATION_MATRIX.md — requirement-to-test/evidence traceability.

If the repository already has equivalent files or naming conventions, extend
those instead of creating duplicate sources of truth. Keep AGENTS.md concise and
link to the detailed specifications.

EACH ROADMAP FILE MUST CONTAIN
1. Outcome and user-visible/business value.
2. Preconditions and dependencies.
3. Exact in-scope work.
4. Explicit out-of-scope work.
5. Component and data contracts affected.
6. Ordered implementation tasks.
7. Required tests and validation commands, using actual repository commands
   where available.
8. Observable acceptance criteria.
9. Security, privacy, cost and source-policy considerations.
10. Risks and unresolved questions.
11. Human approval gates.
12. Definition of complete.
13. Expected handoff state and what the next roadmap can rely on.
14. A 5-hour suggested work breakdown, without pretending the roadmap is
    guaranteed to finish in five hours.
15. A list of likely change areas/files, clearly marked as expected rather than
    guaranteed if repository inspection cannot establish exact paths.

ARCHITECTURAL DECISIONS YOU MUST MAKE OR EXPLICITLY DEFER
- Modular monolith versus services, including worker separation.
- Frontend/backend framework and why it fits the workspace.
- PostgreSQL and vector-search approach.
- Queue/scheduler choice and durability model.
- Authentication approach for a single-owner initial release.
- Runtime AI provider abstraction and embedding provider.
- Search/research provider strategy.
- Market-data provider strategy and freshness requirements.
- Connector interface and permission states.
- Evidence and claim provenance model.
- How source cadence differences fit the hourly coordinator.
- How 10:00 AM IST publication handles missed jobs and incomplete research.
- Testing strategy and deployment target assumptions.

Do not choose paid providers or activate paid services without my approval.
Do not fabricate API access, product capabilities, market data or permissions.
If a provider is not yet chosen, define an adapter contract and list the decision
and information needed to choose it.

IMPORTANT DESIGN RULES
- A source being mentioned does not mean Beacon is authorized to collect it.
- Market capitalization applies to public listed companies, not startup ideas.
  Private valuations must be dated and sourced when disclosed.
- TAM/SAM/SOM must show calculations and assumptions, not unsupported market
  report numbers.
- Do not claim real customer validation from desk research or simulations.
- Do not reject a market solely because it is crowded.
- Up to five daily opportunities; zero is valid.
- No fake metrics, fake integrations or mock/live ambiguity.
- No commits, pushes, deployments, purchases, account creation or external
  writes in the planning task.

REVIEW BEFORE WRITING
Before creating or updating the planning artifacts, summarize:
- Workspace state and relevant files inspected.
- Your proposed product outcome and architecture.
- Proposed nine-roadmap boundaries and dependencies.
- Critical assumptions and unresolved decisions.
- Any conflict with the supplied product brief.

Then create the planning artifacts only. If you encounter a material ambiguity
that changes the product or security posture, do not silently decide it. Record
it as an open decision and recommend a default. You may proceed with a safe,
reversible default where possible.

FINAL PLANNING VERIFICATION
- Check that all nine roadmaps are sequenced and dependencies are acyclic.
- Check that every product requirement maps to a roadmap and validation method.
- Check that no roadmap assumes an integration that is blocked or unapproved.
- Check that hourly ingestion and 10:00 AM publication are separately specified.
- Check that all score weights sum to 100.
- Check that public market cap, private valuation and TAM/SAM/SOM are not mixed.
- Check that no-opportunity days and material updates are covered.
- Check that roadmap acceptance criteria are objectively testable.
- Run documentation/link consistency checks available in the workspace and
  `git diff --check` if Git is available.

STOP after the blueprint is complete. Do not begin Roadmap 1 until I approve
the blueprint and explicitly instruct you to implement it.
```

---

# 4. The nine implementation roadmaps

Each roadmap is an independently executable unit. The roadmap file created during the Blueprint stage is the detailed source of truth. The prompts below are execution entry points: they tell Codex which outcome to deliver and what boundaries to observe.

## Roadmap 1 — Platform foundation and engineering skeleton

**Outcome:** A maintainable Beacon application and worker environment that starts cleanly, persists data in PostgreSQL, supports durable background jobs, has a secure owner-facing application shell, and provides the technical contracts later roadmaps will extend.

**Expected major deliverables:** application structure, root `AGENTS.md`, validated environment configuration, PostgreSQL schema/migrations, Redis and queue setup if justified, worker entry point, authentication, basic navigation/layout, health checks, structured logs, local development instructions and CI-quality commands.

**Not in scope:** real source ingestion, opportunity generation, market research, final dashboard analytics, external production deployment.

**Acceptance evidence:** clean setup instructions work; database migrations apply and roll back or have a documented forward-only strategy; app and worker start; authentication protects private routes; health checks distinguish app/database/queue health; test/typecheck/lint/build commands work; no secrets are committed; no fake product metrics are displayed.

### Codex execution prompt

```text
Implement Roadmap 1 — Platform Foundation.

Read AGENTS.md and the complete Beacon specification, ROADMAP_INDEX.md,
ROADMAP-01-FOUNDATION.md, SYSTEM_ARCHITECTURE.md, DATA_MODEL.md,
SECURITY_COST_RELIABILITY.md, STATUS.md, DECISIONS.md and BLOCKERS.md.
Inspect the current repository and Git status before editing.

Deliver only the foundation outcome defined by Roadmap 1. Establish the
application, backend/API boundaries, PostgreSQL persistence and migrations,
background-worker/queue foundation, secure single-owner authentication,
configuration validation, basic application shell, health checks, logging,
and local development workflow as specified in the approved architecture.

Use the selected stack only after verifying compatibility with the repository
and current official documentation. Do not introduce microservices or packages
without a concrete need. The external production database credentials may not
be available yet; use a local PostgreSQL development setup and keep the
DATABASE_URL configurable. Never claim the external database was tested unless
it was actually connected.

Do not implement source connectors, AI opportunity logic, market research,
daily publication or full dashboard pages in this roadmap. Do not deploy,
commit or push.

Work in small, testable slices. Add tests for configuration, persistence,
authentication, health checks and worker startup. Run relevant migrations,
typecheck, lint, tests and production build. Inspect the final diff.

If a foundation decision blocks future work, explain the issue and propose the
smallest architecture adjustment before making a material change. Update the
roadmap status, STATUS.md, DECISIONS.md, BLOCKERS.md and validation matrix.
Stop when Roadmap 1 acceptance criteria are met. Do not start Roadmap 2.
```

**Roadmap 1 exit gate:** Codex can demonstrate the application, worker, database and test suite running from a clean local setup. The user approves the foundation before Roadmap 2.

---

## Roadmap 2 — Source connector framework and hourly ingestion

**Outcome:** Beacon can collect new permitted data from available sources through independent connectors, normalize and deduplicate it, persist evidence metadata, and run resilient hourly orchestration without one connector failure stopping the others.

**Initial connector priority:** Hacker News, GitHub, Stack Exchange and YC Requests for Startups through a verified permitted access method. Reddit, X and Product Hunt must be permission-gated until the required access and commercial permissions are confirmed.

**Expected major deliverables:** common connector interface, connector registry, per-source configuration and status, credentials handling, incremental cursors/checkpoints, rate-limit management, ingestion jobs, retry/backoff, idempotent storage, source health, source run history, hourly coordinator, mocked contract tests and live tests where credentials exist.

**Not in scope:** semantic clustering, market research, opportunity scoring, final report UI.

**Acceptance evidence:** at least the available permitted initial connectors produce real records; repeated fetches do not duplicate source items; cursors resume correctly; rate limits are respected; one failing connector does not block others; mock tests are explicitly identified; live and permission-required states are distinct; hourly schedule is durable and observable.

### Codex execution prompt

```text
Implement Roadmap 2 — Source Intelligence and Hourly Ingestion.

Read the project instructions, Beacon product requirements, approved
architecture, SOURCE_POLICY_MATRIX.md, DATA_MODEL.md,
ROADMAP-02-SOURCE-INTELLIGENCE.md, validation matrix, current status,
decisions and blockers. Inspect the completed Roadmap 1 implementation and
its tests before changing anything.

Build the common connector contract and source registry. Implement the
permitted initial connectors specified in the roadmap, prioritizing Hacker
News, GitHub, Stack Exchange and YC Requests for Startups only after verifying
the current access method and policy. Implement the Reddit, X and Product Hunt
connector shells and truthful permission/configuration states; do not use
unauthorized scraping or label mocks as live integrations.

Implement incremental fetching, pagination/cursors, normalization, stable
source identifiers, deduplication, idempotent persistence, per-source rate
limits, bounded retry/backoff, source health and run history. Add an hourly
orchestration schedule, but allow each connector to use its own permitted
cadence. A failed source must not block the rest of the run.

Do not implement problem clustering, market research, commercial scoring,
selection or 10:00 AM report generation. Do not purchase API plans or enable
paid sources without explicit approval. Do not deploy, commit or push.

Add connector contract tests, pagination and deduplication tests, rate-limit
and retry tests, partial-failure tests, scheduler tests and live integration
tests only where real credentials are available. Clearly label mocked tests.
Verify stored records and source-run records in the database. Run all relevant
checks and inspect the diff.

If a source is blocked, document the exact permission/credential requirement
and continue with other permitted sources. Update SOURCE_POLICY_MATRIX.md,
STATUS.md, BLOCKERS.md, DECISIONS.md and the validation matrix.
Stop after Roadmap 2. Do not begin Roadmap 3.
```

**Roadmap 2 exit gate:** Demonstrate incremental collection and persistence from available live sources, with truthful connector health and documented blocked sources.

---

## Roadmap 3 — Problem intelligence and evidence graph

**Outcome:** Raw source items become structured, deduplicated, explainable problem evidence and cross-source clusters. Beacon understands the underlying problem before it tries to propose a business.

**Expected major deliverables:** normalization/enrichment pipeline, frustration classifier, first-hand/speculative/promotional classification, problem extractor, embedding provider interface, semantic similarity and clustering, contributor/source diversity accounting, duplicate/repost detection, cluster update/merge/split support, evidence relationships, confidence metadata, processing versions and reprocessing strategy.

**Not in scope:** full competitor/financial research, monetization, feasibility testing, final opportunity selection or daily report.

**Acceptance evidence:** representative labelled test fixtures produce valid structured outputs; duplicate/repost signals are not counted as independent demand; similar wording can cluster when the underlying problem matches; merely similar industry keywords do not force a merge; every extracted statement references evidence; unknown/low-confidence cases remain unclassified or pending rather than hallucinated.

### Codex execution prompt

```text
Implement Roadmap 3 — Problem Intelligence and Evidence Graph.

Read AGENTS.md, PRODUCT_REQUIREMENTS.md, AGENT_WORKFLOWS.md, DATA_MODEL.md,
OPPORTUNITY_EVALUATION.md, ROADMAP-03-PROBLEM-INTELLIGENCE.md, prior roadmap
handoffs, current status, decisions and blockers. Inspect the actual ingested
source records and current connector contracts.

Implement the problem-intelligence pipeline: normalized signal representation,
frustration/intent classification, first-hand versus second-hand/speculative/
promotional classification, structured problem extraction, semantic embeddings
through a configurable provider, contextual clustering, duplicate/repost
handling, contributor/source diversity, evidence-to-problem relationships and
cluster lifecycle operations.

The system must separate a source item from an extracted signal, a problem
statement and a problem cluster. Preserve source provenance and processing
versions. Do not treat likes, reposts or repeated copies as independent people.
Do not infer willingness to pay unless the source actually supports it. Do not
invent missing customer or problem details. Preserve low-confidence and
ambiguous items for review rather than forcing classification.

Implement deterministic business rules where possible and use the runtime model
only for tasks that require semantic reasoning. Validate all model outputs
against schemas. Treat source text as untrusted prompt-injection content.

Do not implement full market research, public-company market-cap lookup,
unit economics, opportunity scoring or daily publication in this roadmap.
Do not change connector access policy. Do not deploy, commit or push.

Add labelled fixtures and tests for classification, extraction, duplicate
handling, cross-source clusters, false merges, cluster updates, missing evidence,
provider failure and reprocessing. Include an evaluation report showing where
classifier/cluster quality is uncertain; do not claim model accuracy without a
measured test set. Run relevant checks and inspect data migrations and diff.

Update STATUS.md, DECISIONS.md, BLOCKERS.md, AGENT_WORKFLOWS.md and the
validation matrix. Stop after Roadmap 3. Do not start Roadmap 4.
```

**Roadmap 3 exit gate:** Demonstrate a source item being transformed into a sourced problem record and correctly associated with a cluster, with tests for duplicate and false-cluster cases.

---

## Roadmap 4 — Market, competitor and financial intelligence

**Outcome:** Beacon can investigate whether a problem sits in a real market, who already serves it, what products cost, what listed competitors are worth, and how large a plausible startup market could be.

**Expected major deliverables:** research-provider abstraction, source-backed claim/evidence model, competitor entity resolution, direct/indirect competitor mapping, product/pricing research, public market-cap provider adapter, timestamped price/market-cap records, disclosed private-company valuation records, bottom-up TAM/SAM/SOM calculator, assumptions register, source freshness and research cache.

**Critical distinctions:** public market capitalization is not the same as private-company valuation; neither is the same as TAM/SAM/SOM. An idea itself has no market capitalization. A private valuation must be dated and sourced, never fabricated. A market-size estimate must expose its formula and assumptions.

**Not in scope:** final commercial decision, complete technical prototype tests, selection scoring and daily publishing.

**Acceptance evidence:** each important market/competitor claim has a citation, access date and confidence; finance data includes currency and timestamp; stale values are disclosed; market-size calculations are reproducible; unsupported information is labelled insufficient evidence; competitor discovery does not claim that no competitor exists merely because search found none.

### Codex execution prompt

```text
Implement Roadmap 4 — Market and Financial Intelligence.

Read the product specification, AGENT_WORKFLOWS.md, DATA_MODEL.md,
OPPORTUNITY_EVALUATION.md, SOURCE_POLICY_MATRIX.md,
ROADMAP-04-MARKET-RESEARCH.md, current status, decisions and blockers. Inspect
problem clusters from Roadmap 3 and the existing provider/configuration patterns.

Implement a source-backed market-research layer. It must identify direct and
indirect competitors, product alternatives, customer segments, product
capabilities and pricing when verifiable. Add competitor entity resolution and
avoid duplicate companies/products. Store claims with source references,
research timestamps, confidence, verification status and freshness metadata.

Implement separate financial concepts:
1. Public-company market capitalization, including ticker/exchange, currency,
   value, timestamp, provider and freshness/delay caveat.
2. Private-company valuation only when credibly disclosed, with disclosure date
   and source. Never fabricate a live private valuation or call it market cap.
3. TAM/SAM/SOM estimates with visible calculations, customer-count and
   revenue assumptions, geography, time horizon and confidence. Prefer
   bottom-up calculations. If evidence is inadequate, return insufficient data.

Use a configurable provider abstraction. Verify official provider documentation,
coverage, licensing, API pricing and rate limits before implementation. Do not
activate paid providers or make purchases without approval. Cache research with
field-specific expiry, but refresh time-sensitive financial values before a
report uses them. Preserve old values and their timestamps for audit history.

Do not implement final profitability/distribution verdicts, technical proof of
concepts, selection gates or daily publication in this roadmap. Do not deploy,
commit or push.

Test competitor matching, unsupported claims, stale data, missing finance data,
currency handling, market-cap timestamping, private valuation provenance and
TAM/SAM/SOM arithmetic. Verify every report claim links to stored evidence.
Run relevant checks and inspect the diff.

Update provider decisions, source policies, status, blockers and validation
matrix. Stop after Roadmap 4. Do not start Roadmap 5.
```

**Roadmap 4 exit gate:** Demonstrate a market-research record with sourced competitors and a reproducible market-size calculation; demonstrate correct handling of missing or stale market-cap data.

---

## Roadmap 5 — Commercial intelligence and Reality Check Lab

**Outcome:** Beacon assesses whether an opportunity can become a viable business, how it could make money, how customers could be reached, and whether the proposed solution can work in practice.

**Expected major deliverables:** payer/buyer identification, revenue and pricing hypotheses, cost and margin assumptions, lightweight unit-economics model, CAC/LTV caveat handling, distribution-channel research, first-10/100/1,000-customer hypotheses, MVP feasibility, dependency/access checks, safe technical proof-of-concept harness where practical, validation-stage taxonomy, risk register and red-team inputs.

**Validation labels:** desk research, independently corroborated demand, technical check, prototype tested, customer interview completed, pilot completed, commercial traction verified. Do not promote one category into another.

**Not in scope:** final selection algorithm and report publication.

**Acceptance evidence:** each candidate identifies a payer and value exchange or states that it is unknown; economics show inputs and assumptions; distribution includes a plausible initial wedge; technical blockers are explicit; sandbox tests are isolated and bounded; no real-world customer validation is claimed without actual evidence; risks and disconfirming evidence are recorded.

### Codex execution prompt

```text
Implement Roadmap 5 — Commercial Intelligence and Reality Check Lab.

Read the Beacon product brief, AGENT_WORKFLOWS.md, DATA_MODEL.md,
OPPORTUNITY_EVALUATION.md, SECURITY_COST_RELIABILITY.md,
ROADMAP-05-COMMERCIAL-REALITY-CHECK.md, previous roadmap outputs, status,
decisions and blockers. Inspect available market/competitor research records.

Build the commercial assessment layer. For each candidate, investigate and
record: payer, buyer, user, value exchange, pricing hypothesis, revenue model,
recurrence, cost drivers, gross-margin assumptions, break-even assumptions and
key economic unknowns. Build a transparent unit-economics calculator. Do not
present hypothetical CAC/LTV or revenue as verified facts; label assumptions
and show formulas.

Build the distribution assessment: realistic initial customer segment,
accessible acquisition channels, first-customer wedge, required partnerships
or platform dependencies, likely sales motion and plausible routes to the
first 10, 100 and 1,000 customers. Distinguish evidence from proposed strategy.

Build the Reality Check Lab. Assess API/data availability, technical constraints,
integrations, security/privacy/regulatory issues, operational complexity and
MVP scope. Where appropriate, run isolated, permissioned, bounded technical
checks or proof-of-concept tests. Record test inputs, environment, observed
outputs and failures. Never contact customers, purchase services, create
accounts, publish externally or perform paid actions without explicit approval.

Use explicit validation states: desk researched, demand corroborated, technically
checked, prototype tested, customer interviewed, pilot completed and commercial
traction verified. A simulation or prototype is not customer validation.

Include independent red-team findings or the structured inputs needed for the
selection stage. Challenge viability, market size, differentiation, acquisition
cost, incumbent response, API dependence and assumptions.

Do not implement final opportunity ranking, hard selection thresholds or daily
publication. Do not deploy, commit or push. Add tests for calculations,
assumption labelling, blocked dependencies, validation-state transitions,
sandbox isolation and unsupported claims. Run relevant checks and inspect diff.

Update status, decisions, blockers, research docs and validation matrix. Stop
after Roadmap 5. Do not start Roadmap 6.
```

**Roadmap 5 exit gate:** Demonstrate a candidate report that names a plausible payer, shows transparent economic assumptions, identifies a distribution wedge, and separates desk research from actual technical/customer validation.

---

## Roadmap 6 — Opportunity scoring, selection gates and ranking

**Outcome:** Beacon can make a consistent, explainable decision about which opportunities deserve deeper consideration and which qualify for the daily shortlist.

**Expected major deliverables:** configurable scoring dimensions and weights, independent evidence-confidence score, mandatory gates, commercial attractiveness, competition classification, confidence penalties for missing evidence, duplicate opportunity resolution, existing-opportunity material-change detection, selection history, rejection reasons, up-to-five daily shortlist contract and a zero-selection state.

**Not in scope:** final 10:00 AM scheduler/report delivery and full UI. The selection engine must expose stable APIs/data contracts for Roadmap 7 and 8.

**Acceptance evidence:** weights sum to 100; scores are reproducible from stored inputs; source diversity does not count reposts as independent contributors; crowded markets are not automatically penalized/rejected; missing data lowers confidence or produces an explicit unknown; mandatory gates cannot be bypassed by a high aggregate score; selected/rejected decisions have reasons; unchanged ideas are not repeated; material updates are recorded.

### Codex execution prompt

```text
Implement Roadmap 6 — Opportunity Selection Engine.

Read PRODUCT_REQUIREMENTS.md, OPPORTUNITY_EVALUATION.md, DATA_MODEL.md,
AGENT_WORKFLOWS.md, ROADMAP-06-SELECTION-ENGINE.md, all prior roadmap
outputs, STATUS.md, DECISIONS.md and BLOCKERS.md. Inspect actual commercial,
market and feasibility result contracts before changing them.

Implement deterministic, explainable scoring with configurable weights. Keep
commercial attractiveness and evidence confidence separate. Validate that
weights total 100. Store per-dimension inputs, score, evidence references,
calculation version, timestamp and explanation so a result can be reproduced.

Implement mandatory evidence/problem/feasibility/red-team gates. A high weighted
score must not bypass a failed mandatory gate. Missing or stale information
must be explicit and must not be silently filled by the model. Apply the
approved starting thresholds (attractiveness >= 70, evidence confidence >= 65)
only as configurable defaults, not constants embedded throughout the code.

Competition is not an automatic rejection. Classify market conditions and
assess whether an opportunity has a credible underserved segment, differentiation,
profitability hypothesis or distribution wedge. Do not give an idea a zero
competition score merely because competitors exist.

Implement duplicate opportunity matching, candidate merge/link rules, material
change detection, score history, rejection/defer reasons, and selection history.
Return a ranked shortlist of up to five eligible opportunities, including a
valid zero-result outcome. Never force a minimum count. Avoid reselecting an
unchanged idea without meaningful new evidence; allow a material update with a
clear explanation.

Do not implement the daily scheduler, report delivery channels or complete
Dashboard UI. Do not deploy, commit or push. Test score arithmetic, gate
precedence, weight validation, missing data, crowded-market cases, duplicate
candidates, material updates, reproducibility and zero-result selection. Run
all relevant checks and inspect the diff.

Update status, decision records, scoring documentation and validation matrix.
Stop after Roadmap 6. Do not start Roadmap 7.
```

**Roadmap 6 exit gate:** Demonstrate at least one accepted candidate, one rejected/deferred candidate and a zero-eligible-candidate case, each with traceable reasons and reproducible scores.

---

## Roadmap 7 — Hourly operations, 10:00 AM IST publication and notifications

**Outcome:** Beacon operates its recurring jobs reliably and publishes a persisted daily report at 10:00 AM IST, including honest empty-day reports, historical snapshots and retry-safe delivery.

**Expected major deliverables:** durable scheduler, hourly discovery coordinator, source-specific cadence configuration, final research refresh cutoff, report-generation pipeline, `Asia/Kolkata` timezone handling, idempotency key, missed-run/catch-up policy, publication records, evidence snapshot, report versioning and notification adapter for optional email/Telegram/Slack.

**Not in scope:** full dashboard, real production deployment, automatic paid notifications or unapproved external delivery.

**Acceptance evidence:** timezone tests prove the correct local schedule; duplicate scheduler triggers do not create duplicate reports; worker restarts and delayed jobs follow the documented catch-up policy; a zero-opportunity report is published; incomplete candidates are excluded or clearly marked pending; notification failure does not lose the stored report; no false claim of exact delivery when the system was offline.

### Codex execution prompt

```text
Implement Roadmap 7 — Scheduling and 10:00 AM IST Daily Publication.

Read PRODUCT_REQUIREMENTS.md, SCHEDULING_AND_PUBLICATION.md,
DATA_MODEL.md, SECURITY_COST_RELIABILITY.md, ROADMAP-07-DAILY-PUBLICATION.md,
all prior roadmap outputs, current status, decisions and blockers. Inspect the
selection engine contract and current durable queue/scheduler implementation.

Implement the hourly discovery orchestration using each connector's permitted
cadence, and a separate daily report pipeline scheduled for 10:00 AM in the
IANA timezone Asia/Kolkata. Store schedule times in a timezone-safe manner; do
not rely on a server's local timezone. Add durable job state, job locking,
retry policies, idempotency keys and exactly-once report persistence semantics
(using transactional/idempotent design rather than assuming the scheduler runs
exactly once).

Implement the publication preparation/cutoff strategy. Refresh time-sensitive
research where needed, run final selection, exclude incomplete candidates from
the qualified list, and publish up to five opportunities with zero allowed.
Persist the exact report content, selected opportunity IDs, score/evidence
snapshot, source coverage, research cutoff and publication timestamp. Handle
missed runs and service restarts using the documented catch-up policy. Never
create duplicate reports for the same report date and publication version.

Implement notification adapters only for explicitly configured providers.
Notification errors must not roll back or delete the persisted report. Do not
send real external notifications until credentials and channel enablement are
explicitly approved.

Do not build the full dashboard or deploy. Do not commit or push. Add tests for
Asia/Kolkata scheduling, daylight/timezone assumptions, duplicate execution,
restart recovery, missed-run handling, incomplete candidate exclusion, zero
opportunities, report snapshots and notification failure. Use a controllable
clock in tests. Run relevant checks and inspect the diff.

Update status, scheduling docs, blockers, decisions and validation matrix.
Stop after Roadmap 7. Do not start Roadmap 8.
```

**Roadmap 7 exit gate:** Demonstrate a test-clock daily publication at 10:00 AM IST, a persisted report, idempotent retry, zero-result report and notification failure isolation.

---

## Roadmap 8 — Complete Beacon dashboard and user workflows

**Outcome:** The user can inspect today's report, understand why opportunities were selected, examine source evidence and research, monitor ingestion/agents, configure permitted sources, and browse historical reports through a coherent application.

**Expected major deliverables:** Today's Beacon, opportunity detail, discovery feed, problem clusters, pipeline/workspace, market/financial intelligence, Reality Check Lab, distribution intelligence, Source Center, historical reports, Agent Operations, settings, optional notification configuration and responsive accessible UI.

**Not in scope:** changing backend selection logic without a documented bug, adding unapproved sources, fake analytics, or implementing new agents not in prior roadmaps.

**Acceptance evidence:** every page uses actual backend data; source status is truthful; all primary interactions work; evidence links open the correct original source; scores and selection reasons match backend results; empty/error/loading states work; filters and pagination work; no hardcoded success numbers; core flows pass end-to-end browser tests.

### Codex execution prompt

```text
Implement Roadmap 8 — Complete Beacon Dashboard and User Workflows.

Read AGENTS.md, PRODUCT_BRIEF.md, PRODUCT_REQUIREMENTS.md,
SYSTEM_ARCHITECTURE.md, all relevant API/data contracts, ROADMAP-08-DASHBOARD.md,
prior roadmap handoffs, STATUS.md, DECISIONS.md and BLOCKERS.md. Inspect the
existing UI and backend endpoints before editing.

Implement the dashboard against the real services and APIs already delivered.
Build the following user workflows: Today's Beacon report; opportunity detail
with evidence and score explanations; discovery feed; problem intelligence and
clusters; opportunity pipeline; market/financial intelligence; Reality Check
Lab; distribution intelligence; Source Center and connector settings; historical
reports; Agent Operations; and application settings.

Use real loading, empty, error, permission-required and stale-data states. Never
hardcode dashboard counts, fabricated connector states, mock research or fake
charts. Clearly distinguish live, delayed, cached, mocked and unavailable data.
Ensure evidence links reference the correct original source and report snapshots
show the information used at publication time. Make filters, pagination, save,
notes, status changes, source tests and manual job triggers functional where
specified. Respect authorization on every action.

Use the established design system and maintain responsive, accessible layouts.
Do not redesign backend scoring or selection behavior unless a verified contract
bug requires it; if one does, document and test the correction. Do not deploy,
commit or push.

Add component, API integration and end-to-end tests for the main user journeys.
Verify a no-opportunity day, a report with opportunities, blocked source access,
failed job, historical report and evidence navigation. Run lint, typecheck,
tests and production build. Inspect the full diff and confirm no fake data remains.

Update status, UI documentation, decisions and validation matrix. Stop after
Roadmap 8. Do not start Roadmap 9.
```

**Roadmap 8 exit gate:** A user can go from Today's Beacon to an opportunity's original evidence, inspect why it passed, inspect source health and browse previous reports without encountering fake data or dead controls.

---

## Roadmap 9 — Production hardening and release readiness

**Outcome:** Beacon is secure, observable, recoverable, cost-controlled, tested end-to-end and ready for a deliberate production deployment after the user approves external credentials and infrastructure.

**Expected major deliverables:** threat-model review, security checks, secret scanning, authorization review, dependency audit, data-retention/deletion workflow, rate and budget guards, agent cost ceilings, durable worker recovery, backups/restore test, monitoring/alerts, operational runbooks, queue saturation behavior, performance/load tests, CI, container/build validation, deployment configuration, environment checklist, end-to-end acceptance and release report.

**Not in scope:** deploying to a paid/production environment, purchasing API plans, sending external customer messages or running destructive production migrations without explicit approval.

**Acceptance evidence:** clean installation/build; migration verification; authorization/security tests; budget hard-stop tests; backup restoration evidence; queue recovery tests; scheduler/publication tests; end-to-end user journey; source-policy review; deploy instructions; known-issue and blocker report. No unresolved critical/high severity issue may be silently accepted.

### Codex execution prompt

```text
Implement Roadmap 9 — Production Hardening and Release Readiness.

Read all repository instructions, product requirements, architecture,
security/cost/reliability docs, source policy matrix, testing and deployment
docs, ROADMAP-09-PRODUCTION-READINESS.md, all prior roadmap outcomes,
STATUS.md, DECISIONS.md and BLOCKERS.md. Inspect the complete application,
Git status, tests, configuration and current deployment assumptions.

Perform a production-readiness review and fix issues within the approved scope.
Review authentication and authorization, API input validation, secret handling,
unsafe rendering, prompt-injection defenses, SSRF protections for URL tools,
rate limiting, source policy/retention, audit logs, dependency vulnerabilities,
database access, migrations, backup/restore, job retries and cost ceilings.

Verify per-source rate limits, daily/monthly AI budgets, per-opportunity budgets,
maximum retries, agent timeouts and hard-stop behavior. Verify that a failed or
misbehaving agent cannot create unbounded loops or execute unauthorized external
actions. Inspect public/market-data freshness and evidence attribution.

Test worker restart and recovery, queue backlog behavior, hourly collection,
missed daily report handling, exactly-once report persistence, Asia/Kolkata
10:00 AM schedule, notification failure isolation and source degradation.
Run end-to-end acceptance from clean setup through source ingestion, problem
clustering, market/financial research, reality check, scoring, selection and
daily report. Distinguish live tests from mocks and list unavailable external
credentials clearly.

Add or verify CI checks, production build, container/deployment configuration,
backup and restore runbook, environment variable checklist, observability and
incident runbooks. Do not perform a real production deployment, purchase a plan,
change external account settings, run destructive production migrations, commit
or push without separate explicit approval.

Run all relevant checks. Fix critical/high severity issues or mark them as
release blockers with evidence and remediation steps. Produce a final report
listing verified capabilities, live versus mocked integrations, test results,
known issues, blockers, deployment steps and remaining human actions.

Update STATUS.md, BLOCKERS.md, DECISIONS.md, TESTING.md, DEPLOYMENT.md and the
validation matrix. Stop after Roadmap 9. Do not claim production deployment if
only release readiness was verified.
```

**Roadmap 9 exit gate:** The user receives an evidence-based release-readiness report. Production deployment remains a separate explicit user decision.

---

# 5. Reusable Execution Prompt — use this for any roadmap

Use this if you want a consistent wrapper instead of pasting the full roadmap prompt every time. Replace the bracketed values. The roadmap file itself remains the detailed source of truth.

```text
You are continuing the BEACON project using GPT-6.3 ASTRA HIGH.

CURRENT TASK: Implement Roadmap [N] — [ROADMAP NAME].

SOURCE OF TRUTH:
- AGENTS.md
- docs/beacon/BEACON_CODEX_EXECUTION_PACK.md
- docs/beacon/ROADMAP_INDEX.md
- docs/beacon/roadmaps/ROADMAP-[NN]-[NAME].md
- docs/beacon/STATUS.md
- docs/beacon/DECISIONS.md
- docs/beacon/BLOCKERS.md
- docs/beacon/VALIDATION_MATRIX.md
- Any specifications explicitly referenced by the selected roadmap.

Before editing:
1. Read all applicable files above.
2. Inspect the current code, tests, Git status and the previous roadmap handoff.
3. Confirm the selected roadmap's prerequisites are met.
4. Identify existing work, uncommitted changes and risks.
5. Propose a short execution plan and list the files/components likely to change.
6. Identify any conflict between the roadmap and the actual repository.

EXECUTION RULES:
- Implement only the selected roadmap and necessary fixes to its dependencies.
- Preserve unrelated and pre-existing user changes.
- Treat the approved product specification as the outcome contract.
- Follow the existing architecture unless evidence justifies a change.
- If a material architecture or scope change is required, explain options,
  trade-offs and downstream roadmap impact before proceeding with that change.
- Make reversible engineering decisions independently and record them.
- Do not fabricate API access, credentials, market data, test results or source
  permissions.
- Label tests as live, mocked, simulated or manually verified accurately.
- Never weaken or delete a test just to make the suite pass.
- Do not install paid services, purchase plans, contact customers, create
  accounts, publish externally, deploy, commit or push without explicit approval.
- Use bounded retries, timeouts and budgets for agent or research operations.
- Keep the code changes coherent and production-oriented.

VALIDATION:
- Add or update tests for the work.
- Run the selected roadmap's required tests and repository checks.
- Fix failures caused by this roadmap.
- Run typecheck, lint and production build where applicable.
- Inspect the final diff and check for secrets, fake data and unfinished paths.
- Record the actual commands and observed outcomes, not intended outcomes.

HANDOFF:
- Update the roadmap status and ROADMAP_INDEX.md.
- Update STATUS.md with completed tasks, current state and exact next action.
- Update DECISIONS.md for material decisions.
- Update BLOCKERS.md for external dependencies and unresolved issues.
- Update VALIDATION_MATRIX.md with evidence for requirements tested.
- List live, mocked, blocked and unverified integrations separately.
- State whether the roadmap acceptance criteria passed.

STOP after the selected roadmap. Do not automatically start the next roadmap.
If the roadmap cannot be completed safely in this work window, finish a coherent
sub-slice, leave the project runnable, record remaining work and tell me exactly
how to resume. The five-hour window is a planning target, not permission to
skip validation.
```

---

# 6. How to give Codex instructions after setup

Once the Blueprint Prompt has created the project documents and you have approved them, your normal instructions can be short.

### Start a roadmap

```text
Implement Roadmap 1 using the approved roadmap file and the reusable execution
protocol. Stop at its acceptance gate and report verification evidence.
```

### Continue a partially completed roadmap

```text
Continue Roadmap 2 from the exact checkpoint in STATUS.md. First inspect the
current diff and test results. Do not repeat completed work. Finish the remaining
acceptance criteria and stop before Roadmap 3.
```

### Review before moving forward

```text
Do not start the next roadmap. Audit the most recently completed roadmap
against its acceptance criteria. Run any missing checks, inspect the diff,
identify unverified claims and report pass/fail/blocker status. Fix issues within
that roadmap's scope.
```

### Ask Codex to plan a roadmap before executing it

```text
Prepare Roadmap 4 for execution. Read its specification and inspect current
repository state. Give me the proposed task sequence, expected changes, risks,
external dependencies and validation commands. Do not edit code until I approve.
```

### Change direction or add a requirement

```text
PRODUCT CHANGE REQUEST:
[Describe the new requirement or correction.]

Do not immediately edit code. First assess its impact on the product contract,
architecture, data model, security, source permissions, costs, current roadmap
and later roadmaps. Identify conflicts and propose the smallest coherent change.
Update the relevant specification/roadmap after approval, then implement only
the scope I authorize. Preserve unrelated working behavior and tests.
```

### Handle a newly discovered dependency

```text
You have found a dependency or blocker that may change the roadmap sequence.
Pause implementation at a safe checkpoint. Explain the evidence, why the current
sequence is blocked, the options, cost/security/permission implications and the
recommended adjustment. Propose the smallest change to the roadmap files. Do not
silently skip a roadmap or fabricate a workaround.
```

### Ask for a second-opinion architecture review

```text
Perform an adversarial architecture review of the current Beacon implementation
and planned roadmap. Do not modify files. Look for unnecessary complexity,
fragile assumptions, source-policy violations, data-model problems, reliability
risks, cost explosions, agent orchestration errors and gaps between requirements
and tests. Prioritize findings by severity and propose actionable corrections.
```

---

# 7. Human intervention rules — what Codex may decide vs what you should approve

## Codex may decide independently

- Internal module and file organization.
- Naming, types and validation schemas.
- Unit-test structure and fixtures.
- Query/index improvements that preserve behavior.
- Retry/backoff implementation within approved limits.
- Refactoring that does not change product behavior.
- Selection of a free, maintained dependency within the approved stack, after checking compatibility and security.
- Reversible implementation details recorded in `DECISIONS.md`.

## Ask you before proceeding

- Activating a paid API, data provider, hosting service or model plan.
- Changing source collection method or using a source with unclear commercial permissions.
- Sending data to a new third-party processor.
- Changing the database provider or performing a destructive schema/data migration.
- Enabling real customer outreach, messaging or external publication.
- Production deployment, DNS changes, billing changes or production secrets.
- Relaxing evidence thresholds or changing the definition of a qualified opportunity.
- Changing the daily publication time or adding a mandatory minimum number of ideas.
- Removing security controls, test requirements or retention/deletion requirements.

## When the roadmap should change

Codex should propose a change if:

- A prerequisite is unavailable or technically impossible.
- Official source policy prevents the planned integration.
- A dependency is unsupported, unsafe or incompatible.
- Testing reveals the current architecture cannot meet reliability requirements.
- A later roadmap's required contract must be established earlier.
- New evidence shows that a product requirement is contradictory or impractical.

The proposal must state: what changed, evidence, options, recommendation, affected files, downstream impact, cost/security implications and how acceptance criteria will change. Do not let Codex re-plan the whole product for a minor implementation detail.

---

# 8. Session-end checklist

At the end of every work window, require Codex to report:

1. Roadmap and subtask worked on.
2. What changed, with key file paths.
3. What works end-to-end.
4. Commands actually run and their results.
5. Tests passed, failed, skipped and not run.
6. Live integrations versus mocks versus blocked integrations.
7. Known bugs and unresolved risks.
8. Database migrations or environment changes required.
9. Budget/credential/permission issues.
10. Whether roadmap acceptance criteria passed.
11. Exact next task and whether user approval is needed.
12. Confirmation that no commit, push or deployment was performed unless separately authorized.

Do not accept “completed” as evidence. Accept observed behavior, test output and inspectable artifacts.

---

# 9. Final product acceptance — the end-to-end Beacon test

Before calling Beacon release-ready, verify the entire chain:

1. Application and worker start from a documented clean setup.
2. Database migrations run and data persists across restarts.
3. At least the available authorized connectors collect real records.
4. Source permission and rate-limit states are truthful.
5. Hourly orchestration runs and connector failures are isolated.
6. New source items are normalized and deduplicated.
7. Signals become structured problem evidence.
8. Related problems cluster correctly without counting reposts as independent demand.
9. Market research identifies competitors with sourced claims.
10. Public market capitalization is dated, sourced and currency-aware where relevant.
11. Private valuations are used only when disclosed and sourced.
12. TAM/SAM/SOM calculations are reproducible and expose assumptions.
13. Commercial evaluation identifies payer, revenue hypothesis and cost assumptions.
14. Distribution assessment identifies a realistic initial customer acquisition wedge.
15. Technical checks are distinguishable from real customer validation.
16. Red-team review can reject a weak candidate.
17. Scoring is reproducible and hard gates cannot be bypassed.
18. A crowded but commercially attractive market can pass when evidence supports it.
19. A zero-opportunity day is handled correctly.
20. A daily report persists at the 10:00 AM Asia/Kolkata schedule and is idempotent.
21. Historical reports preserve the evidence snapshot used at publication time.
22. Notification failure does not lose the report.
23. User can inspect the report, score breakdown and original evidence in the dashboard.
24. Cost ceilings, retry limits and security controls work.
25. Backup/restore and operational recovery procedures are verified.
26. Live integrations, mocks, blockers and unverified assumptions are clearly reported.

Production deployment is a separate user-approved action. Passing this checklist
means release readiness has been verified; it does not mean the system has been
deployed or that commercial opportunities are guaranteed to succeed.

---

# 10. Official Codex workflow references

Use the current official material when Codex UI, CLI or workflow behavior changes:

- Long-horizon tasks with Codex: https://developers.openai.com/blog/run-long-horizon-tasks-with-codex
- Iterating development workflows with Codex: https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex
- Codex prompting guide: https://developers.openai.com/cookbook/examples/codex/codex_prompting_guide
- Using Goals in Codex: https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex

The project files are the durable source of truth. Chat history is not a substitute for repository-owned specifications, roadmap status, decisions and validation evidence.
