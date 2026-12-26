# Beacon

[Blueprint](docs/beacon/PRODUCT_BRIEF.md) · [Nine roadmaps](docs/beacon/ROADMAP_INDEX.md) · [Current status](docs/beacon/STATUS.md) · [Decisions](docs/beacon/DECISIONS.md) · [Validation](docs/beacon/VALIDATION_MATRIX.md)

**Autonomous Startup Opportunity Discovery, Research & Intelligence Agent**

Beacon continuously monitors authorized information sources for customer frustrations, repeated unmet needs, product dissatisfaction, failed approaches, and emerging business demand. It researches the markets behind those signals, evaluates commercial and technical feasibility, investigates monetization and distribution, challenges its own conclusions, and publishes a small, evidence-backed set of startup opportunities every morning at **10:00 AM India Standard Time**.

> **Roadmap 1** provides a private owner workspace, health checks, PostgreSQL migrations and a durable local smoke job. Roadmap 2 adds the hourly discovery framework and authenticated source health. Live ingestion awaits authorization. AI, reports and the full dashboard remain future stages. See [current status](docs/beacon/STATUS.md).

[![Beacon system health after a successful local worker check](docs/screenshots/owner.png)](docs/screenshots/README.md)

[View desktop and mobile screenshots](docs/screenshots/README.md) · [Set up Beacon locally](#9-local-development-and-configuration)

---

## 1. What Beacon is — and is not

Beacon is an always-on market-intelligence and opportunity-selection system. It is designed to help a founder decide which business opportunities deserve attention, not to produce a large list of entertaining startup ideas.

Beacon is **not**:

- A random startup idea generator.
- A keyword scraper that treats every complaint as demand.
- A system that assumes low Product Hunt engagement means a company failed.
- A competitor-avoidance tool that automatically rejects crowded markets.
- An AI report writer that invents market sizes, customer interest, financial figures, or validation results.
- A system that claims a prototype or automated test proves customer demand.

Its operating principle is:

**Evidence first. Commercial reasoning second. Independent challenge before selection.**

A crowded market may be attractive when customers already spend money, current products leave important needs unmet, and a credible product or distribution wedge exists. Beacon should optimize for the probability of building a viable business—not novelty alone.

## 2. The operating model

Beacon has two main cycles.

### 2.1 Continuous discovery

The central discovery coordinator runs on an hourly schedule. Each source connector follows its own allowed polling cadence and rate limits; the hourly orchestration target never overrides source terms or technical access restrictions.

A typical discovery cycle:

1. Check connector health and whether a fetch is due.
2. Fetch new or updated source records using incremental cursors where supported.
3. Normalize and deduplicate records.
4. Persist permitted metadata, content, and evidence references.
5. Classify relevant signals and extract underlying problems.
6. Link problems to existing clusters or create new clusters.
7. Update candidate opportunities when material evidence changes.
8. Queue deeper research only for candidates that merit it.
9. Record run status, source freshness, errors, usage, and cost.

A failed connector must not stop the remaining connectors. Ingestion must be idempotent and safe to retry.

### 2.2 Daily opportunity publication

At **10:00 AM `Asia/Kolkata`**, Beacon publishes the day's report to its dashboard.

- Default maximum: up to five opportunities.
- Minimum: zero.
- Selection: ranked, evidence-backed, and subject to mandatory evaluation gates.
- Repeats: only when meaningful new evidence changes the opportunity or its assessment.
- Incomplete research: excluded from the qualified set or clearly marked pending.
- Empty result: publish an honest no-qualified-opportunity report.

The report must be stored even if an optional notification channel fails. Scheduler retries and restarts must not create duplicate daily reports.

## 3. Sources Beacon is designed to investigate

Beacon uses independent, replaceable connectors. The intended source ecosystem includes:

| Source | Signals to investigate | Access principle |
|---|---|---|
| Reddit | Repeated complaints, workarounds, requests for alternatives, willingness-to-pay signals | Authorized API/access and applicable permissions |
| X / Twitter | Public frustration, switching intent, emerging pain, product dissatisfaction | Official permitted API access and usage limits |
| Product Hunt | Product feedback, founder postmortems, pivots, discontinuations, launch and positioning lessons | Approved integrations and permitted use |
| YC Requests for Startups | Strategic market theses and requested startup directions | Official/publicly permitted access; requests are not demand proof |
| Hacker News | Ask HN, Show HN, founder and developer pain points | Official API |
| GitHub | Repeated issues, feature requests, discussions, tooling gaps | Official API and applicable repository/API terms |
| Stack Exchange | Recurring technical problems and inadequate tooling/workflows | Official API and applicable API terms |
| Future sources | Indie Hackers, app reviews, G2/Capterra, Trustpilot, communities, RSS, licensed datasets, imports | Verify source permissions, licensing, and retention first |

Beacon must not bypass authentication, access controls, rate limits, paywalls, or source policies. A connector without credentials or permission must show a truthful state such as `not_configured` or `permission_required`; it must not pretend to be connected. Mock fixtures may be used in tests but must be identified as mock data.

The original Demand-Finder project is a **conceptual reference only**: [github.com/Sidd7arth/Demand-Finder](https://github.com/Sidd7arth/Demand-Finder). Beacon is intended as a clean rebuild, not a blind copy.

## 4. How an opportunity is evaluated

Beacon follows this pipeline:

```text
Authorized sources
       ↓
Incremental ingestion and normalization
       ↓
Deduplication and evidence provenance
       ↓
Frustration classification and problem extraction
       ↓
Cross-source problem clustering
       ↓
Market and competitor research
       ↓
Financial and market sizing analysis
       ↓
Monetization and distribution assessment
       ↓
Technical feasibility and reality checks
       ↓
Independent skeptic / red-team review
       ↓
Explainable scores and mandatory selection gates
       ↓
Daily 10:00 AM IST report
```

### 4.1 Market and financial intelligence

Beacon must distinguish the following concepts:

- **Public market capitalization:** Market value of a listed company's equity, with ticker, exchange, currency, source/provider, and data timestamp. Data may be delayed and must be labeled accordingly.
- **Private-company valuation:** A disclosed valuation or funding-related figure may be reported with its date and source. Private companies do not have an observable real-time public market capitalization.
- **TAM:** Total Addressable Market.
- **SAM:** Serviceable Available Market.
- **SOM:** Serviceable Obtainable Market.

Market sizing should show assumptions, sources, calculations, and methodology. Prefer bottom-up estimates such as realistic target customers multiplied by plausible annual revenue per customer. Market size, company valuation, funding, revenue, and market capitalization are different metrics and must never be conflated.

### 4.2 Commercial and distribution analysis

For every serious candidate, Beacon investigates:

- Who experiences the problem and who pays to solve it?
- What are customers spending today?
- What product, service, or workaround do they currently use?
- What is meaningfully underserved?
- What pricing and recurring-revenue model could work?
- What are the likely serving costs and margin constraints?
- How can the first 10, 100, and 1,000 customers realistically be reached?
- What distribution wedge is accessible: communities, SEO, integrations, marketplaces, partnerships, direct sales, product-led growth, or another channel?
- What assumptions remain unverified?

Customer acquisition cost, lifetime value, margins, and break-even estimates must be sourced or explicitly labeled as hypotheses. Do not present speculative unit economics as historical performance.

### 4.3 Reality checks

Beacon distinguishes:

- Desk researched.
- Source verified.
- Technical check passed.
- Prototype tested.
- Customer interviewed.
- Pilot completed.
- Commercially validated.
- Not tested.

A successful automated test does not prove customer demand. A prototype does not prove product-market fit. Human customer validation must be labeled as pending until it has actually happened.

### 4.4 Explainable selection

Beacon keeps two separate scores:

1. **Commercial attractiveness (0–100):** problem severity, demand momentum, willingness to pay, existing spending, market potential, distribution, competitive position, technical feasibility, customer reachability, and scalability/margins.
2. **Evidence confidence (0–100):** independent sources, first-hand evidence, contributor diversity, source quality and recency, research completeness, competitor verification, financial-data reliability, and technical-test coverage.

Suggested starting thresholds are 70/100 commercial attractiveness and 65/100 evidence confidence, together with mandatory problem, feasibility, and independent-review gates. These values must be configurable and versioned. They are not a quota mechanism. Beacon is allowed to select zero opportunities.

The owner requires independent firsthand demand on at least two permitted platforms and credible buyer spending or willingness to pay. Overall, Balanced and Personalized rankings share these gates. See [evaluation rules](docs/beacon/OPPORTUNITY_EVALUATION.md).

Every selection and rejection must be explainable and traceable to evidence.

## 5. Daily Beacon report

The primary product experience is **Today's Beacon**.

Each selected opportunity should include:

- Opportunity name and one-line business description.
- The customer problem and target segment.
- Why the opportunity matters now.
- Supporting source signals and independent evidence.
- Market category and sourced TAM/SAM/SOM, where supportable.
- Relevant competitors, pricing, and public market capitalization where applicable.
- Private-company valuation disclosures only when available and properly dated.
- What the proposed business would build and how it could differentiate.
- Who pays, pricing hypothesis, revenue model, cost/margin considerations.
- Distribution strategy and a plausible first-customer acquisition wedge.
- Research and technical tests completed.
- Remaining assumptions, missing evidence, and reasons the idea could fail.
- Commercial attractiveness and evidence-confidence scores.
- Beacon verdict: `BUILD`, `VALIDATE FIRST`, `INVESTIGATE FURTHER`, or `REJECT`.
- The single most valuable next validation action.

The report should be concise enough to scan but link to a detailed research record. It should also explain why selected opportunities outranked the strongest alternatives. A no-qualified-opportunity report is a successful output when nothing passes the gates.

## 6. Intended application areas

The dashboard is planned around these primary workspaces. Their implementation status must be checked in `docs/beacon/STATUS.md`.

| Workspace | Purpose |
|---|---|
| Today's Beacon | Daily 10:00 AM report and selected opportunities |
| Discovery Feed | New signals, sources, dates, classifications, and evidence |
| Problem Intelligence | Problem clusters, cross-source evidence, and demand trends |
| Opportunity Pipeline | Candidate stages, research status, selections, rejections, and history |
| Market & Financial Intelligence | Competitors, pricing, market sizing, valuations, and assumptions |
| Reality Check Lab | Technical checks, prototypes, validation experiments, and unresolved risks |
| Distribution Intelligence | Customer segments, channels, positioning, and acquisition hypotheses |
| Source Center | Connector setup, authorization, health, schedules, and ingestion history |
| Historical Reports | Searchable daily reports and prior evidence snapshots |
| Agent Operations | Jobs, agent stages, failures, retries, model usage, cost, and source health |
| Settings | Database, model/provider, timezone, thresholds, budgets, and notifications |

The UI should be professional, calm, information-dense, and evidence-oriented. Avoid generic AI-dashboard decoration, meaningless statistics, fake data, and inert controls. Design clear loading, empty, error, stale, disconnected, and permission-required states.

## 7. Technology direction

The exact stack must be approved in the blueprint and recorded in `docs/beacon/DECISIONS.md`. The intended baseline is:

| Layer | Preferred direction |
|---|---|
| Application UI | Next.js, React, TypeScript |
| Styling and components | Tailwind CSS and a consistent accessible component system |
| API/backend | TypeScript modular application/service layer with runtime validation |
| Persistence | PostgreSQL, migrations, and optional pgvector where justified |
| Background work | Proposed PostgreSQL queue with pg-boss and a separate worker |
| AI | Local, hosted and hybrid modes with provider and model per agent, separate embeddings and bounded tool use |
| Research | Search and market-data providers selected after access, quality, cost, and terms review |
| Tests | Unit, integration, database, worker/scheduler, and end-to-end tests |
| Local development | Reproducible local setup, potentially Docker Compose |

Prefer a modular monolith with separate worker processes over premature microservices. Do not introduce a technology simply because it appears in this list; verify current compatibility, maintenance, licensing, operational burden, and suitability before finalizing it.

### Development model vs runtime model

The user may select GPT-6.3 ASTRA HIGH as the Codex coding model. That does not mean Beacon can call the same model through an application API. Beacon's deployed runtime must use a provider/model for which a real, documented API and credentials exist. Never invent an endpoint or claim a runtime connection that has not been verified.

## 8. Repository and project documentation

The project is delivered through a blueprint and nine implementation roadmaps. The expected documentation structure is:

```text
.
├── AGENTS.md
├── README.md
├── docs/
│   ├── Beacon_Codex_Roadmap_Execution_Pack.md
│   └── beacon/
│       ├── ENGINEERING_CONTRACT.md
│       ├── BLUEPRINT_PLANNING_BRIEF.md
│       ├── TESTING.md
│       ├── PRODUCT_BRIEF.md
│       ├── PRODUCT_REQUIREMENTS.md
│       ├── SYSTEM_ARCHITECTURE.md
│       ├── AGENT_WORKFLOWS.md
│       ├── DATA_MODEL.md
│       ├── SOURCE_POLICY_MATRIX.md
│       ├── OPPORTUNITY_EVALUATION.md
│       ├── SCHEDULING_AND_PUBLICATION.md
│       ├── SECURITY_COST_RELIABILITY.md
│       ├── ROADMAP_INDEX.md
│       ├── VALIDATION_MATRIX.md
│       ├── DECISIONS.md
│       ├── BLOCKERS.md
│       ├── STATUS.md
│       └── roadmaps/
│           ├── ROADMAP-01-FOUNDATION.md
│           ├── ROADMAP-02-SOURCE-INTELLIGENCE.md
│           ├── ROADMAP-03-PROBLEM-INTELLIGENCE.md
│           ├── ROADMAP-04-MARKET-RESEARCH.md
│           ├── ROADMAP-05-COMMERCIAL-REALITY-CHECK.md
│           ├── ROADMAP-06-SELECTION-ENGINE.md
│           ├── ROADMAP-07-OPERATIONS-AND-PUBLICATION.md
│           ├── ROADMAP-08-DASHBOARD.md
│           └── ROADMAP-09-PRODUCTION-READINESS.md
├── src/                     # Owner application, platform and source ingestion
├── workers/                 # Queue consumers and hourly coordinator
├── tests/                   # Unit, PostgreSQL and browser tests
└── ...
```

The blueprint may refine the exact structure, but it must preserve the nine roadmap outcomes and the separation of project requirements, architecture, decisions, blockers, status, and validation criteria.

### Nine roadmap outcomes

| # | Roadmap | Expected outcome |
|---:|---|---|
| 1 | Platform foundation and engineering skeleton | A reproducible application foundation, configuration, persistence, workers, authentication/security baseline, and developer workflow |
| 2 | Source connector framework and hourly ingestion | Authorized source connectors, incremental collection, idempotent storage, scheduling hooks, and source-health visibility |
| 3 | Problem intelligence and evidence graph | Normalized signals, classification, problem extraction, semantic clusters, and traceable evidence relationships |
| 4 | Market, competitor and financial intelligence | Sourced competitor research, pricing, public market caps, disclosed private valuations, and transparent market sizing |
| 5 | Commercial intelligence and Reality Check Lab | Monetization, economics, distribution, technical feasibility, prototype checks, and explicit validation status |
| 6 | Opportunity scoring, selection gates and ranking | Explainable scoring, evidence confidence, hard gates, rejection rationale, and opportunity history |
| 7 | Hourly operations, 10:00 AM IST publication and notifications | Reliable jobs, daily report persistence, timezone correctness, recovery, and independent notification delivery |
| 8 | Complete Beacon dashboard and user workflows | Real-data dashboard pages and fully functioning user workflows |
| 9 | Production hardening and release readiness | Security, observability, cost controls, performance, backups, recovery, deployment documentation, and end-to-end verification |

Five-hour work windows are planning boundaries, not deadlines. A roadmap may require multiple windows. At the end of each window, update status, test evidence, decisions, blockers, and the exact resume point. Do not begin the next roadmap automatically when acceptance criteria are incomplete.

## 9. Local development and configuration

Use Node 24 LTS, npm 11 and a local Docker engine running Linux containers. The locked project uses PostgreSQL 17. On this Windows machine the system Node is 22. In each PowerShell terminal, use the existing workspace-local toolchain with the following line from the project root.

```powershell
$env:Path = "$(Resolve-Path .local/runtime/node_modules/node-win-x64/bin);$(Resolve-Path .local/runtime/node_modules/.bin);$env:Path"
node -v
npm.cmd -v
```

On a fresh checkout use an installed Node 24 and npm 11 instead. Run the following from the project root. Use npm.cmd if the PowerShell npm shim is disabled.

```text
npm ci
docker pull postgres:17-alpine
npm run setup:local
npm run db:migrate
npm run db:migrate
```

Setup prompts for a new 16–128 character owner password. It creates a persistent loopback-only Docker container named `beacon_dev` and separate ignored files under `.local/` for web, worker and migration credentials. Keep that folder private. Setup refuses to overwrite existing files. The second migration should report zero pending changes. On a later day use `docker start beacon_dev` if stopped. Do not rerun setup to perform upgrades.

Start `npm run worker` in one terminal and `npm run dev` in another. Open [the local workspace](http://127.0.0.1:3000) using that exact origin in a current Chromium browser. Choose **Run check** and wait for **complete**. The shell displays the last five real job runs. Stop each process with Ctrl+C. Use `docker stop beacon_dev` to stop only the development database.

See [.env.example](.env.example) for the environment contract. Shell variables take precedence, so unset unrelated database credentials first. Never use a shared Next.js environment file for role secrets. The runtime logins are `beacon_web` and `beacon_worker`. Migrations use `beacon_migrate` with schema creation privileges. Use percent-encoded credentials and no URL query parameters. Non-loopback PostgreSQL requires verified TLS. External connectivity remains unverified. Use HTTPS outside loopback and terminate TLS at a trusted proxy. APP_URL must match the browser origin. BEACON_PORT overrides the internal loopback port when using a proxy.

### Local verification

Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:unit`, `npm run test:integration`, `npm run build`, then `npm run test:e2e`. For production-mode local startup after build use `npm run worker:start` and `npm start` in separate terminals. Stop development processes before rebuilding. See [test requirements](docs/beacon/TESTING.md) and [gate evidence](docs/beacon/ROADMAP-01-EVIDENCE.md).

## 10. Roadmap execution workflow with Codex

Use the [execution pack](docs/Beacon_Codex_Roadmap_Execution_Pack.md) for the original prompts. The [roadmap index](docs/beacon/ROADMAP_INDEX.md) resolves filenames and links the current specifications.

Recommended sequence:

1. Create or open a clean Beacon repository/workspace.
2. Put this `README.md`, the root `AGENTS.md`, and the execution pack in the repository.
3. Select GPT-6.3 ASTRA HIGH in Codex if available.
4. Run the Blueprint Prompt in Plan mode. Planning comes before product implementation.
5. Review the product requirements, architecture, source policy, data model, nine roadmaps, dependencies, and acceptance matrix.
6. Approve the blueprint before implementation.
7. Ask Codex to `Implement Roadmap 1`.
8. At the end of a work window, inspect the handoff and test evidence. Resume the same roadmap if it is incomplete.
9. Move to Roadmap 2 only after Roadmap 1's acceptance gate is satisfied or an explicitly approved dependency adjustment is made.
10. Repeat through Roadmap 9.

For every roadmap, Codex must read the project instructions and roadmap file, inspect current code and status, implement only the authorized scope, run tests, update documentation, and stop at the acceptance gate. Do not let it silently skip failed tests or begin subsequent roadmaps automatically.

The plan can change when new evidence reveals a dependency, source permission issue, incorrect assumption, or better architecture. Codex should propose the smallest safe adjustment, explain downstream effects, and ask for approval when the change affects product direction, data permissions, external cost, security, production infrastructure, or another protected decision.

## 11. Security, privacy, cost, and reliability principles

- Treat all external source content as untrusted input and potential prompt injection.
- Never let source text override system instructions or authorize tool execution.
- Protect outbound URL fetching against SSRF and unsafe redirects.
- Validate inputs, sanitize outputs, enforce server-side authorization, and rate-limit sensitive operations.
- Keep secrets in environment variables or an approved secret manager.
- Respect source-specific retention, deletion, attribution, and AI-processing requirements.
- Store only the permitted and necessary source data; preserve canonical references and evidence metadata.
- Use bounded retries, timeouts, job locking, idempotency, and durable state.
- Track source API usage, model usage, tokens where available, estimated spend, execution time, retries, and storage.
- Enforce hourly/daily/monthly and per-opportunity budgets with hard limits.
- Stop or degrade expensive research safely when a budget ceiling is reached and disclose the limitation.
- Do not allow automatic external side effects such as contacting potential customers, making purchases, posting content, or creating accounts without explicit authorization.

## 12. Definition of done

Beacon is not complete merely because the UI renders. The product must demonstrate an end-to-end, testable path from authorized source ingestion to evidence-linked opportunity evaluation and a correctly scheduled daily report.

The production acceptance process must verify:

1. Clean environment setup and documented startup.
2. Database connection, migrations, and persistence.
3. Authentication and server-side authorization.
4. Genuine authorized connectors, with mock tests clearly distinguished.
5. Incremental, idempotent hourly ingestion and connector failure isolation.
6. Signal classification and problem extraction.
7. Cross-source clustering and evidence traceability.
8. Competitor, market, and financial research with citations and timestamps.
9. Transparent TAM/SAM/SOM arithmetic and assumptions.
10. Monetization, distribution, technical feasibility, and validation-state distinctions.
11. Red-team review, scoring, hard gates, and rejection explanations.
12. Daily report publication at 10:00 AM `Asia/Kolkata`, including retry/restart and duplicate-prevention behavior.
13. Historical report persistence and notification failure isolation.
14. Budget ceilings, operational logs, and failure recovery.
15. Full relevant automated tests, production build, security review, and deployment documentation.

Every acceptance result must be supported by actual test output, reproducible instructions, or clearly identified external verification. Unavailable permissions and credentials must remain explicit blockers—not false claims of completion.

---

## 13. Project status and next step

Use [status](docs/beacon/STATUS.md) for implementation evidence, [source policy](docs/beacon/SOURCE_POLICY_MATRIX.md) for permissions, [blockers](docs/beacon/BLOCKERS.md) for external prerequisites and [decisions](docs/beacon/DECISIONS.md) for confirmed choices and proposals.

**Current gate.** Run `npm run db:migrate` to apply migration 003 before restarting an existing workspace. Sign in and open [local source diagnostics](http://127.0.0.1:3000/api/sources) for JSON source health. The [Roadmap 2 evidence](docs/beacon/ROADMAP-02-EVIDENCE.md) describes how to approve a scope and verify live collection.
