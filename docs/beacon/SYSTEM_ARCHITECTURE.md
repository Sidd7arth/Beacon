# System architecture

Proposed baseline for review • [Decisions](DECISIONS.md) · [Data model](DATA_MODEL.md) · [Operations](SCHEDULING_AND_PUBLICATION.md) · [Security](SECURITY_COST_RELIABILITY.md)

## A single application with two processes

```text
Owner browser ─HTTPS─> Next.js pages and route handlers ─> owner use cases
                                                             │
                             shared typed domain modules <────┘
                                       │
                         PostgreSQL + pgvector + job schema
                                       │
                    supervised worker and schedule reconciliation
                       │              │                │
                 source adapters   research + AI    notification outbox
                       └──── policy, approved destinations and budgets ────┘
```

Only the web process accepts owner traffic. The worker needs no public listener. Both use the same versioned contracts, authorization policies, repositories and deterministic calculations. Neither relies on process memory for truth. The diagram shows logical dependencies. Each outbound operation passes its policy checks **before** network access.

| Boundary | Owns and exposes | Must delegate |
| --- | --- | --- |
| Web | Authenticate, validate, map errors, render safe views | Writes to use cases, long tasks to queue |
| Ingestion | Due decisions, cursor, observations, health | Terms to policy registry, interpretation to problem processing |
| Evidence | Source revisions, claims, rights checks, removals | Reads through permission-aware projections only |
| Problem intelligence | Signals, statements, cluster revisions and aliases | Language and vector work to configured adapters |
| Research | Competitors, claim freshness, financial facts, estimates | External lookups to allowlisted adapters |
| Commercial review | Buyer, distribution, economics, feasibility, challenge | Arithmetic to deterministic functions, tests to isolated harness |
| Selection | Gates, score versions, ranking and decision history | Publication to report service |
| Publication | Cutoff, snapshot, publication key, outbox | Delivery to separately authorized handlers |
| Operations | Leases, attempts, metering, limits and audit | No implicit retries in provider clients |

## Technical choices

Use one npm project, strict TypeScript, React with Next.js App Router in Node runtime, a separately compiled Node worker and Zod for runtime schemas. Prefer server-rendered reads with small interactive controls. Use accessible native controls and CSS tokens. Avoid a second API server and public registration. Select Node 24 LTS and PostgreSQL 17 with supported patches as the proposed compatibility target. Pin exact compatible versions and a lockfile after Roadmap 1 checks maintenance, licensing, security and Windows/Linux execution.

Use parameterized SQL via node-postgres with explicit transaction scopes and forward migrations. pg-boss owns a separate queue schema. The application owns domain leases, job keys, schedules, history and an outbox. Start with pgvector exact cosine search restricted to matching model space, then measure before approximate indexing. Require the extension by Roadmap 3. No implicit substitute for a missing database, model or extension.

## Request and job contracts

Proposed paths describe behaviors for later implementation. All private endpoints require a same-owner session and private, non-shared caching. Mutations require CSRF validation, actor, audit event and idempotency key. Reusing a key with a different request is a conflict. Require an expected revision on edits. Store request digests and safe outcomes, never credentials.

| Operation | Input | Result |
| --- | --- | --- |
| GET /health/live and /health/ready | None | Minimal alive flag or 503 when dependencies unavailable. Private diagnostics separate database, queue, migrations and worker heartbeat |
| POST /api/session and DELETE /api/session | Owner credentials or current session | Rotate or revoke cookie. Return generic failure for invalid login |
| GET /api/reports and /api/reports/{date} | Date in configured zone, optional version, cursor | Published snapshots only, coverage, late time, permitted evidence, next cursor |
| GET /api/signals, /api/clusters, /api/opportunities | Allowlisted filters, cursor, limit and optional ranking view | Items, stable IDs, classifications, provenance summaries, next cursor |
| GET /api/opportunities/{id} | Candidate and optional revision | Claim links, calculations, tests, reviewer, decisions, history |
| GET /api/sources, /api/runs, /api/settings | Optional source, stage, time range | Health, safe failure, usage, active config without secrets |
| PATCH /api/settings and /api/sources/{id} | Versioned allowlisted nonsecret changes | New revision or actionable validation conflict. Cannot grant new source rights |
| POST /api/runs | Permitted task type, target ID, reason | 202 with run ID or existing run. Manual requests obey cadence and budget |
| POST /api/opportunities/{id}/actions | Save, note or owner workflow status | Owner annotation revision, independent of evaluation and gates |
| POST /api/clusters/{id}/actions | Reviewed merge or split, member IDs, revision and reason | New cluster revision, invalidated downstream work and audit trail |

Read pages use opaque validated keyset cursors bound to filters and stable (sort value, ID), default 25, maximum 100. Return 400 for invalid input, 401/403 for authentication/authorization, 404 for missing records, 409 for conflicting state, 429 with retry time for throttling and 503 for unavailable dependencies. Return a stable error code, safe summary and trace ID. Never leak provider responses. Reject unsupported methods.

**Worker envelope.** Use job ID, type, schema version, domain key, target revision, requested time, due time, deadline, trace, actor, configuration revision and attempt. Payloads contain identifiers. On claim, load current rights and work revision. A superseded revision returns a recorded skip. Commit output, lineage and follow-up intent on the same database client. A dispatcher can enqueue twice after a crash. Consumers must accept only one committed effect per key. See [scheduling](SCHEDULING_AND_PUBLICATION.md).

## A candidate across boundaries

An issue revision and an independent question revision each yield an evidence-linked statement. A cluster revision groups them. A candidate binds that revision to a segment and proposed solution. Research binds a dated competitor claim to its source. A buyer statement supports payment. A separate reviewer sees that evidence before deterministic gates run. Selection writes the full decision, then publication references the exact revisions. No service reconstructs yesterday's report from today's mutable candidate.

## Execution environments

- **Development** uses a local PostgreSQL service or pinned container with isolated test databases. Expose services only on loopback. Use the owner's eventual DATABASE_URL through secret injection. External connectivity is unverified.
- **Target** is one always-on Linux deployment with two independently supervised processes, private PostgreSQL, TLS ingress, limited outbound access and controlled migrations. Separate web, worker and migration roles. Stateless web replicas are possible later. Start with one scheduler and test overlapping instances.
- **Limits** include host sleep, unavailable extensions, provider approvals, pool contention and local inference capacity. Reserve database connections for the worker and maintenance. A static export or request-only host cannot perform this workload alone. No host or billing plan is selected.

See [official technical references and alternatives](DECISIONS.md). Proposed paths and commands become binding only after their roadmap establishes and verifies them.
