# Roadmap 2 — Source intelligence and hourly ingestion

**Local checks passed · Live acceptance blocked** · Depends on [R1](./ROADMAP-01-FOUNDATION.md) · Next [R3](./ROADMAP-03-PROBLEM-INTELLIGENCE.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The owner can tell which original platforms supplied fresh records, which are blocked and whether an hourly pass lost or duplicated data.

## 2. Preconditions and dependencies

R1 accepted with working database, worker and policy checks. Re-read current official terms for each scope. Obtain actual rights before any live fetch. Fixture development can proceed while approvals are missing.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [SOURCE_POLICY_MATRIX](../SOURCE_POLICY_MATRIX.md), [DATA_MODEL](../DATA_MODEL.md), [SCHEDULING_AND_PUBLICATION](../SCHEDULING_AND_PUBLICATION.md), [SECURITY_COST_RELIABILITY](../SECURITY_COST_RELIABILITY.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Seven registry entries, authorized access for available initial sources, blocked states for the rest, source health, removal handling, rate-aware incremental collection and a durable hourly coordinator.

## 4. Out of scope

No expanded discovery sources, automatic RFS scraping, semantic clusters, model processing, commercial scoring or 10 AM publication.

## 5. Components and contracts

Connector.describe returns capabilities, scope and policy revision. checkAccess reports reasons without fetching. fetchPage accepts cursor, fixed upper bound, quota and abort signal, returns normalized references, edits, deletions, next cursor, hasMore and provider reset. A source run owns its checkpoint, counters, gap records and next due time.

## 6. Ordered tasks

1. Refresh policy matrix with actual authorization evidence, deadlines and allowed fields. Register Hacker News, GitHub, Stack Exchange, YC RFS, Reddit, X and Product Hunt. Distinguish strategic inputs and demand platforms.
2. Implement common contract, replay fixtures and blocked descriptors first. Prioritize approved HN, GitHub, Stack Exchange and YC paths. Keep Reddit, X and Product Hunt gated until separately cleared.
3. Map stable source IDs and canonical links, handle equal timestamps, cursor expiry, upstream edits, tombstones, rate headers and pagination. Commit a page, cursor and event together.
4. Dispatch due scopes once per hour, fence stale workers and isolate failed sources. Bound pagination. Expose last success, skips, quota, cursor age and gaps through authenticated reads.
5. Exercise synthetic contract suites for all states. For each cleared source only, run a small live page, repeat, interrupt and resume. Reconcile counts against PostgreSQL and document verified scope.

## 7. Tests and commands

`npm run test:unit`, `npm run test:integration` and, only after clearance, `npm run test:live -- --source <approved-scope>`. Substitute the approved scope identifier. Attach separately labeled live counts, rate responses and restart evidence.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R2.1 | Enumerate registry with no secrets, expired approval and a disabled source. | Seven entries only. Permission, configuration and disabled states are distinguishable. Blocked requests make zero network calls. |
| R2.2 | Advance the clock through two hourly slots with a daily source, one 429 and one healthy fixture. | Daily scope runs once at most, reset time is honored, healthy scope progresses and duplicate tick has no duplicate effect. |
| R2.3 | Replay two pages with overlap, edits, equal timestamps and a crash before cursor commit. | One native item per identity, distinct genuine revisions, no skipped item and identical completed checkpoint after replay. |
| R2.4 | Withdraw a permitted fixture, expire a grant, simulate an inaccessible page. | Access is blocked, relevant content purged, no unsupported claim survives and permanent gaps are visible. |
| R2.5 | Record authorized live item references, safe timestamps, cursor and row counts before and after replay and restart. | At least one real permitted platform and every available approved initial connector demonstrate collection. No duplicate rows. With none, this gate stays blocked. |

## 9. Security, privacy, cost and source policy

Read-only least privilege, safe user agent, restricted response size, no session scraping, no paid calls or raw payload logs. Do not forward to AI. Reconcile upstream removals before the policy deadline.

## 10. Risks and unresolved questions

Terms may leave zero authorized connectors. A single usable platform can prove ingestion but cannot satisfy downstream commercial qualification. YC RFS is strategic only.

## 11. Human approval gates

Require documented source rights and owner approval for new commercial terms, paid access or external transfers. Never use a mock pass to waive the live gate.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

Under the [parallel plan](../PARALLEL_WORK.md), B owns future authorized collection and redacted replay/restart evidence. A checks it against R2.5 and consolidates the record. Any local placeholder or isolated preparation remains outside the live result.

R3 receives a stable evidence revision stream, source policy and deletion events, run diagnostics, verified live examples where permitted and explicitly blocked platform inventory.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Refresh access decisions |
| 1–2 h | Build contract fixtures |
| 2–3 h | Implement one permitted page path |
| 3–4 h | Check checkpoint and scheduler |
| 4–5 h | Reconcile evidence and blockers |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`src/sources/registry`, `src/sources/connectors`, `src/policy`, `src/evidence`, `workers/discovery`, `db/migrations`, `tests/sources`, `.env.example`.

Actual changes are in `src/sources`, migrations 002 and 003, the existing worker, `GET /api/sources`, the read-only live verifier and the unit, integration and browser tests. The 2026-12-27 review covers DNS checks, provider errors, mid-hour reset, grant changes, bounded work and fixture isolation. See [R2 evidence](../ROADMAP-02-EVIDENCE.md). Resume with documented clearance for a compatible scope, then perform the live collection, replay and restart exercise. Roadmap 3 remains gated.
