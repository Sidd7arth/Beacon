# Roadmap 1 verification record

27 December 2026 IST · Local Windows x64 regression run · [Acceptance criteria](roadmaps/ROADMAP-01-FOUNDATION.md) · [Reproduction steps](../../README.md)

**R1 accepted. All five local checks passed again.** The initial checks ran before the first commit using the working files and pinned [lockfile](../../package-lock.json). No release tag, deployment or provider credentials exist from this work.

## Combined R1 and R2 verification on 27 December

Used workspace-local Node 24.24.0, npm 11.21.3 and the locally available PostgreSQL 17 image. Two separate copies each ran `npm ci --offline --no-audit --no-fund` from the lockfile with 186 installed packages. npm warned about the Argon2 install script. Native hashing and password verification worked in both environments. A separate `npm audit` reported zero known vulnerabilities. The production build also passed from a clean copy.

| Observation | Copy 1 | Copy 2 |
| --- | --- | --- |
| Two `npm run db:migrate` calls on a new disposable database | 3 applied, 0 pending on repeat | 3 applied, 0 pending on repeat |
| pgvector probe | Unavailable | Unavailable |
| Parallel `npm run worker` and `npm run dev` | Ready and served sign-in | Ready and served sign-in |
| Ephemeral owner sign-in and private source read | HTTP 200, 7 blocked, no secret canaries in process output | HTTP 200, 7 blocked, no secret canaries in process output |

The combined [command record](ROADMAP-02-EVIDENCE.md) covers both TypeScript targets, production builds, tests and quality checks. Added checks for an invalid internal port, a future job delivered early and login session rotation. Repeated the prior drift, role isolation, rollback, duplicate delivery, process death, database restart, outage, browser, audit and zero-spend exercises. No permanent owner provisioning or external persistence was needed.

## Original R1 run on 26 December

## Reproduction and observed results

System Node was 22.16.0. Used workspace-local Node 24.24.0 and npm 11.21.3, Docker Engine 29.6.1, the postgres:17-alpine image, local Chrome with Playwright, and an ephemeral HTTPS proxy using Git for Windows OpenSSL. The downloaded image digest was sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325. R1 needs no Redis, external database or AI services.

| Requirement | Procedure | Observation |
| --- | --- | --- |
| R1.1 | Two separate clean installation directories, first npm ci with install scripts disabled, second standard npm ci. npm audit in each. After correcting the development launcher, run migrations and start npm run dev and npm run worker in each with fresh local credentials, once by environment injection and once via role files. | Both installed 186 packages and reported zero known npm vulnerabilities. Both returned ready, served sign-in and accepted a test owner login. No standing test credentials retained. Missing database configuration and an invalid timezone fail at both entry points with field names only. |
| R1.2 | Run npm run db:migrate twice per setup. On an isolated test DB change a checksum, attempt migration, restore it, deliberately abort an enqueue and restart PostgreSQL after a completed job. | Applied counts 1 then 0. Drift blocked migration and readiness. Rollback left no outbox entry. One durable marker survived restart. Runtime roles could not create tables or delete migration history. PostgreSQL reported vector unavailable. |
| R1.3 | HTTPS browser session, wrong password, valid login, private read/write denial, cross-origin and missing-header requests, idle and absolute expiry, logout, replay and rate limit. | Anonymous 401, invalid CSRF 403, allowed action observed, secure HttpOnly Strict cookie, replay and expiry 401, sixth failed login 429. Owner actions audited. Password, verifier, cookie and URL canaries absent from captured process output. |
| R1.4 | Expire a lease, race two identical requests, kill a real consumer between database commit and queue acknowledgement, send a duplicate, start a replacement, pause queue, age heartbeat, shut down PostgreSQL. | Old lease rejected, new attempt completed. Third expired claim exhausted retries. Duplicate produced one effect and one committed attempt for its run. Queue and heartbeat failures detected independently. Disconnection returned readiness 503 and liveness 200. Graceful shutdown removed the worker heartbeat. |
| R1.5 | Run the full command set below. Inject a test provider with denied permission, invalid cost and positive cost. | No unauthorized dispatch. Separate TypeScript worker and Next.js production builds succeeded. Dev and production entry points exercised locally. |

## Original R1 test counts before ingestion was added

| Command | Result |
| --- | --- |
| npm run typecheck | Passed both TypeScript targets |
| npm run lint | Passed |
| npm run format:check | Passed |
| npm run test:unit | 4 passed, [unit cases](../../tests/unit/config.test.ts) |
| npm run test:integration | 4 passed, [PostgreSQL and worker cases](../../tests/integration/platform.test.ts) |
| npm run build | Passed worker compilation and Next.js webpack build |
| npm run test:e2e | 1 passed, [owner journey](../../tests/browser/owner.spec.ts) on production build |

Observed and corrected duplicate validation labels, dynamic Docker host port changes across restart, a Windows file URL import, Next environment flag propagation, worker startup validation order, strict typing and an ambiguous browser locator. Disabled Next's generated instruction files so root engineering instructions stay owner-controlled. Test copies and temporary database containers were removed.

## Limits

The smoke task has a 15-second application lease, three claim attempts and a 15-minute deadline. The separate worker heartbeat expires after 90 seconds. These settings are for the short internal check only. The cost boundary currently refuses every nonzero or unknown price. It has no live billing integration.

The local test harness used randomly generated owner credentials. The interactive owner password prompt and an operator's permanent database are separate from the automated suite. No permanent password was chosen on behalf of the owner. No production security, data permissions, hosting, real provider or external database claims are made. pgvector needs an extension-capable instance by R3.
