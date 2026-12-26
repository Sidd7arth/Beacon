# Roadmap 7 — Operations and daily publication

**Not started** · Depends on [R6](./ROADMAP-06-SELECTION-ENGINE.md) · Next [R8](./ROADMAP-08-DASHBOARD.md)

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The owner can rely on one dated private report, including empty and late days, and can tell what was known at the cutoff.

## 2. Preconditions and dependencies

R6 accepted. Inspect R2 coordinator, R1 durable worker and R6 result schema. Confirm schedule zone, proposed cutoff, local-date version key, approved channels and recovery policy.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [SCHEDULING_AND_PUBLICATION](../SCHEDULING_AND_PUBLICATION.md), [DATA_MODEL](../DATA_MODEL.md), [OPPORTUNITY_EVALUATION](../OPPORTUNITY_EVALUATION.md), [SECURITY_COST_RELIABILITY](../SECURITY_COST_RELIABILITY.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Harden existing hourly operation, add independent daily preparation and release, immutable snapshots subject to removal, restart reconciliation, history and optional delivery contracts.

## 4. Out of scope

No parallel replacement coordinator, live channel activation, revised qualification logic, complete dashboard or deployment.

## 5. Components and contracts

Prepare(date, cutoff, modeRevision) persists a private evidence snapshot. Release(date, version) returns the existing or newly committed report. Delivery intent is unique by report, channel and destination. Store missing, failed, insufficient, no-qualified and qualified outcomes separately.

## 6. Ordered tasks

1. Inject a clock. Reconcile hourly due keys on startup and periodic checks. Prove overlapping schedulers do not duplicate effects. Separate publication capacity from discovery backlog.
2. Create 08:30 refresh, 09:45 freeze, stored draft and 10:00 Asia/Kolkata release. Capture coverage, original revisions, funding and market caveats, mode, score details, reasons and next action.
3. Revalidate access and mandatory gates under a date lock. Commit report, snapshots, selection history and outbox atomically. Test failure before and after commit.
4. Implement late recovery by date, evidence withdrawal, missed records and authorized correction history. Prevent historical reconstruction using later information.
5. Exercise disabled and simulated notification channels, retry limits and ambiguous receipts. Add private historical reads and document a recovery drill.

## 7. Tests and commands

npm run test:unit, npm run test:integration and npm run test:recovery. Run controlled clocks under UTC and a DST-observing host zone. Preserve report counts, schedule traces and outbox records.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R7.1 | Advance UTC and non-IST hosts across local midnight, 09:45, 09:59:59 and 10:00 IST, including an hourly overlap. | Correct local day, no early report, one scheduled release, hourly policy unaffected. 10:00 IST maps to 04:30 UTC in the fixture. |
| R7.2 | Race two workers, crash before commit and retry after commit. | One committed version, one set of rank rows and delivery intents, no partial report or duplicated selection. |
| R7.3 | Use healthy zero, one usable source, failed review, revoked proof and late research fixtures. | Distinct outcomes and coverage. No incomplete item enters the shortlist. Later facts wait until next cutoff. |
| R7.4 | Restart at 11:20 IST and after several missed dates. Change a score and withdraw a reference. | Original mode and scores remain, restricted content is removed, actual lateness recorded and unrecoverable dates marked missed. |
| R7.5 | Simulate transient rejection, permanent failure, ambiguous send and disabled destination. | Published report survives. Only safe retries occur, ambiguous sends await reconciliation and disabled channels send nothing. |

## 9. Security, privacy, cost and source policy

Notification destinations are off by default. Never leak source excerpts to an unauthorized channel. Use safe redaction, bounded backfills and separate quotas for operational recovery.

## 10. Risks and unresolved questions

Host sleep, queue contention or database unavailability can delay release. Recovery is observable. Scheduler delivery is not a database uniqueness guarantee.

## 11. Human approval gates

Seek owner approval before changing the publication policy, correcting a published version, configuring real recipients or sending messages.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

R8 receives published and historical projections, evidence references, late and empty outcomes, delivery status and safe operator actions.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Reconcile clocks and keys |
| 1–2 h | Prepare frozen drafts |
| 2–3 h | Race publication transactions |
| 3–4 h | Recover missed dates |
| 4–5 h | Verify isolated delivery |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`workers/schedule`, `workers/recovery`, `src/publication`, `src/delivery`, `src/history`, `db/migrations`, `tests/scheduling`.

These are forecasts. Reconcile with the actual repository before editing.
