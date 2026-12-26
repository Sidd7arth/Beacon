# Roadmap 1 — Platform foundation

**Passed locally and accepted by the owner on 2026-12-26** · Depends on Blueprint review · Next [R2](./ROADMAP-02-SOURCE-INTELLIGENCE.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The owner can start a protected workspace and verify that data and jobs survive process restarts. Later stages can rely on one validated runtime and one persistent store.

## 2. Preconditions and dependencies

Blueprint reviewed, explicit instruction to implement Roadmap 1, clean inventory of existing work, supported local Node and PostgreSQL available or a separately approved setup path. No external database credentials required.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [SYSTEM_ARCHITECTURE](../SYSTEM_ARCHITECTURE.md), [DATA_MODEL](../DATA_MODEL.md), [SECURITY_COST_RELIABILITY](../SECURITY_COST_RELIABILITY.md), [DECISIONS](../DECISIONS.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Web and worker entry points, strict types, migrations, owner authentication, health, audit, policy and cost interfaces, safe job execution and reproducible local workflow.

## 4. Out of scope

No live connectors, model calls, research, ranking, scheduled briefs, polished dashboard or deployment.

## 5. Components and contracts

Create owner/session, config revision, migration ledger, audit, job run/attempt, policy, reservation and outbox contracts. Validate DATABASE_URL, APP_URL, APP_TIMEZONE, owner verifier reference and role-specific secrets at startup. Expose the session and health routes. Readiness checks migration parity, database, queue and worker freshness separately.

## 6. Ordered tasks

1. Confirm versions, licenses, advisories and supported OS. Establish npm lockfile, strict build targets for Next.js and the worker, lint, formatting, unit, database and browser scripts. Verify commands on a clean checkout or clean copy.
2. Build environment schema with safe errors, separate public and private settings, UTC storage and Asia/Kolkata schedule validation. Document local database provisioning and test database isolation.
3. Apply forward SQL migrations with checksums and a separate role. Prove transaction rollback and process restart persistence. Probe pgvector availability for R3 without pretending it exists.
4. Provision pg-boss in its own schema. Implement a harmless internal smoke task, unique effect key, outbox dispatcher, lease fencing, heartbeat, graceful shutdown and operator-visible attempts.
5. Add owner login/logout, session rotation, CSRF, server checks, minimal private shell, diagnostics and audit. Implement zero-spend default, bounded retry and no-op provider interfaces with explicit unavailable state.
6. Exercise full setup twice, kill and restart worker mid-task, test access from a clean browser and record dependency decisions, real scripts and reproducible local runbook.

## 7. Tests and commands

npm ci, npm run db:migrate twice, npm run dev and npm run worker in separate terminals, npm run test:integration and npm run test:e2e. Record clean setup and startup output for both processes.

Also run the [common checks](../TESTING.md) for changed components. The [command record](../ROADMAP-01-EVIDENCE.md) gives tested scripts and observations. Build before the browser test. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R1.1 | Clean install and build, then omit DATABASE_URL and supply an invalid timezone. | Both processes start with valid config. Each invalid case fails safely with field name only. No fallback store. |
| R1.2 | Apply twice, provoke checksum mismatch on an isolated copy, restart and read a committed marker. | Second apply is a no-op, drift blocks readiness, marker survives and failed transaction leaves no partial row. |
| R1.3 | Request private reads and writes anonymously, with bad CSRF, then after login and logout. | Denied requests make no change. Authorized request succeeds. Old cookie is rejected and audit contains no secret. |
| R1.4 | Enqueue duplicate smoke task, stop consumer after effect and restart. Disconnect test database. | One committed effect, traceable attempts and truthful stale heartbeat or database 503. Liveness remains separate. |
| R1.5 | Run the R1 scripts, inspect logs with canary secrets and simulate an unapproved charge using a test double. | Web and worker builds pass, logs omit canaries and paid request is denied before dispatch. |

## 9. Security, privacy, cost and source policy

Use disposable local database names and loopback access. Reject nonlocal test URLs. No secrets in example files. Do not claim an external connection. Use a restricted runtime role, separate migration authority and explicit test clocks.

## 10. Risks and unresolved questions

Missing runtime, Git metadata, native password library support, database privileges or extension support can affect the baseline. Record supported versions and hard failures. No automatic database substitution.

## 11. Human approval gates

Get approval for a changed persistence provider, external auth service, paid infrastructure or any destructive schema action. Owner accepts the foundation before R2.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R2 receives actual setup commands, executable migration and queue foundations, private authorization helpers, policy and budget boundaries, and a clean setup transcript.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Inspect and pin toolchain |
| 1–2 h | Set up config and database |
| 2–3 h | Exercise queue and restart |
| 3–4 h | Protect shell and health |
| 4–5 h | Verify and document gaps |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`package.json`, `package-lock.json`, `tsconfig files`, `.env.example`, `src/app`, `src/domain`, `src/config`, `src/db`, `db/migrations`, `workers/main.ts`, `tests/foundation`, `README.md`.

Actual delivery includes the package and lockfile, strict compiler and lint configuration, Next App Router, role-specific configuration, application SQL, pg-boss worker, local provisioning and tests. See [verification evidence](../ROADMAP-01-EVIDENCE.md) and [status](../STATUS.md). All five requirements passed locally. External persistence remains unverified. The owner accepted R1. The 2026-12-27 regression check included two clean installs, session rotation and early smoke delivery.
