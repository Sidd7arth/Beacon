# Roadmap 2 implementation and acceptance

27 December 2026 IST · [Roadmap](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) · [Source policies](SOURCE_POLICY_MATRIX.md)

Local fixture work is implemented. The live acceptance check is blocked until a source is approved for Beacon's use. No upstream ingestion requests or paid API calls were made.

## Operation

Apply `npm run db:migrate` before restarting an existing installation. [Migration 003](../../db/migrations/003_source_controls.sql) adds policy controls and distinguishes live observations from fixtures. Existing observations default to unverified. A blank approval reference or infinite review timestamp fails migration. Correct the operator record using documented terms before retrying. This migration grants no access. Only revocation can edit an existing grant. Issue a higher revision for all other changes.

Run `npm run db:migrate` before starting the updated web and worker. Migration 002 preserves Roadmap 1 rows. The existing worker starts a separate pg-boss consumer for source jobs and reconciles the latest Asia/Kolkata hour slot at startup and each minute thereafter. PostgreSQL stores the slot, skipped outcomes and enqueue in one transaction. It coalesces older slots after downtime. A lease lasts 90 seconds and renews before each request. A 10-second request bound, three lease claims, 20 requests including removal checks, and a 15-minute deadline bound each run. Failed provider requests wait until a later allowed hourly slot. Before each request the worker checks the current grant, source schedule, provider hold and UTC request budget. Queue retries cannot reset the source-run limits.

When the next allowed poll is later in the current hour, the coordinator stores its due time and uses pg-boss delayed delivery. The worker also checks the due time when claiming the run, so a duplicate or early delivery cannot start a request. Health reports cadence, the later of the provider hold and scheduled due time, transport type per run and the age in seconds of the open window or completed checkpoint. New policy revisions do not inherit the last scope's success, cursor or reported quota.

Authenticated `GET /api/sources` returns seven entries with state, all locally known checks that block access, policy revision, last success, due time, provider quota, completed checkpoint and up to five runs per source. It exposes no credential, approval reference, raw content or source item. The worker and fixture code share the connector interface. Only the restricted Stack Exchange adapter has a live transport. The remaining entries show their applicable policy and configuration state.

The Stack Exchange path uses one approved Stack Overflow tag and unauthenticated API requests. It stores the native question ID, generated canonical link and creation or edit dates. It discards title, body, author and account information. Page progress and evidence revisions commit together. The window uses ascending activity, a fixed upper bound and five minutes of overlap. A new approved scope starts with up to 65 minutes of history. A resumed window can span at most 24 hours. Older gaps are counted when the next window is created. After an expired cursor, retry the window from page one once. A second expiration holds the scope for operator review. Changing the approved scope revision clears its checkpoint. The upstream list is mutable, so the overlap reduces pagination loss without promising a point-in-time provider snapshot.

Each eligible run checks up to 30 oldest retained references before fetching new pages. A successful by-ID response with an omitted reference withdraws that reference. HTTP errors never imply a deletion. Expiry and revocation immediately exclude evidence from the current projection. The worker purges expired or withdrawn records and emits withdrawal events containing internal identifiers only. The retention interval starts at observation of each stored revision. Reconciliation capacity and backups need review against the actual grant before activation.

## Activation and live verification

1. Put the approved scope and supporting terms in a private operator record. Confirm that it covers the intended commercial purpose, API access, default response envelope, stored fields, retention, attribution, quota, no charge, removal handling and backups. If the grant requires author attribution or another field that the current metadata path does not support, keep it blocked until the adapter satisfies that grant.
2. With the migrator role, add an explicit `beacon.source_policy` revision for `stack_exchange` with the narrow tag in `scope`. Set `approval_ref` to the private record identifier. Set real `reviewed_at` and `expires_at`, positive approved `retention_seconds` and `daily_requests`, and affirm `collection`, `storage` and `zero_cost` only under the documented rights. Leave `revoked_at` empty until withdrawal. Runtime roles cannot add or modify grants. No approval row ships with the code.
3. Let the worker run on the next eligible hour. Run `npm run test:live -- --source stack_exchange` using the same role environment. This read-only diagnostic checks current permissions, successful live processing and distinct stored item counts. Inspect the run records, repeat across a real restart and compare IDs, checkpoint and row counts before accepting R2. Never force an extra poll inside the approved interval.
4. If authorization is withdrawn, set `revoked_at` on the active revision. The projection denies access immediately. Verify that the running worker and backup handling meet the applicable purge deadline. Locale, approval terms and evidence are private. Record only redacted proof in status.

## Acceptance evidence

| Check | Evidence | Status |
| --- | --- | --- |
| R2.1 | Unit registry and access checks. Browser verifies anonymous denial and seven blocked sources in the running app. | Passed locally |
| R2.2 | Real local PostgreSQL with synthetic clock and connector fixtures. Concurrent ticks, daily cadence, isolated 429, mid-hour reset, missed slot coalescing and delayed pg-boss delivery. The 20-request ceiling and expired deadline leave the window incomplete. | Passed locally |
| R2.3 | Page overlap and edits, equal timestamps, abort before commit, lease reclaim and resumed cursor. Forced a database error during checkpoint update. Zero partial items or new events survived. Replaying the identical request created one item, one event and one revision. An R1 audit marker survived upgrade. | Passed locally |
| R2.4 | By-ID reconciliation withdraws evidence, incomplete replies fail closed and inaccessible pages increment the gap count. Expiry purges retained data. In-flight revocation prevents writes. The worker cannot amend access or cadence. Cursor retry is bounded. | Passed locally |
| R2.5 | No reviewed permission record and no live verification. Fixture records are never counted. | Blocked |

The private owner workspace remains the Roadmap 1 shell. Source diagnostics are available through the authenticated API. R3 evidence processing and publication were outside this implementation.

## Commands and results

Windows, Node 24.24.0, npm 11.21.3, Docker PostgreSQL 17 and local Chrome. Working files on the initial uncommitted branch. See [clean installs and startup](ROADMAP-01-EVIDENCE.md).

| Command | Combined R1 and R2 result |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm run format:check` | Passed |
| `npm run test:unit` | 11 passed, including [source response, DNS and quota checks](../../tests/unit/sources.test.ts) |
| `npm run test:integration` | 16 passed across [platform](../../tests/integration/platform.test.ts), [ingestion](../../tests/integration/sources.test.ts) and [queue](../../tests/integration/source-queue.test.ts) |
| `npm run build` | Worker TypeScript and Next.js webpack production builds passed |
| `npm run test:e2e` | 1 [HTTPS owner journey](../../tests/browser/owner.spec.ts) passed, including anonymous denial, session rotation, authenticated source reads and service interruption |
| Authorized live replay and restart | Blocked. The database-only verifier was tested against synthetic evidence and a revoked grant. It returned `live_proof_missing` with zero live items, then `blocked`. Both exited 1 as required. No provider request was made. |

The original 26 December run had 8 unit, 11 integration and 1 browser test. The 27 December run supersedes those counts. No approval was supplied. The network path, real provider counters, actual deletion deadline and restart with live data remain unverified.

PowerShell checked 354 local Markdown links, matched 45 requirement IDs across all nine roadmaps and the matrix, and counted 135 numbered sections. A limited sensitive-pattern scan found no matches across 82 project files. `git diff --check` and individual checks on both new files passed. The existing staged index separately flagged four Markdown hard breaks on lines 7–10 of the original execution pack. The staging area and that document were preserved.
