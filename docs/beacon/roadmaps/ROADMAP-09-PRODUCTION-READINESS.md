# Roadmap 9 — Production readiness

**Not started** · Depends on [R8](./ROADMAP-08-DASHBOARD.md) · Next Separate release decision

[Index](../ROADMAP_INDEX.md) · [Status](../STATUS.md) · [Decisions](../DECISIONS.md) · [Blockers](../BLOCKERS.md) · [Engineering contract](../../../AGENTS.md)

## 1. Outcome and value

The owner receives a reproducible release decision with measured limits, recovery evidence, costs and remaining risks before choosing whether to deploy.

## 2. Preconditions and dependencies

R8 accepted. Collect R1–R8 evidence, known blockers and isolated test infrastructure with approved data. Agree workload and recovery objectives before recording readiness.

Read [PRODUCT_REQUIREMENTS](../PRODUCT_REQUIREMENTS.md), [SECURITY_COST_RELIABILITY](../SECURITY_COST_RELIABILITY.md), [SOURCE_POLICY_MATRIX](../SOURCE_POLICY_MATRIX.md), [SCHEDULING_AND_PUBLICATION](../SCHEDULING_AND_PUBLICATION.md), [SYSTEM_ARCHITECTURE](../SYSTEM_ARCHITECTURE.md), [DATA_MODEL](../DATA_MODEL.md), [VALIDATION_MATRIX](../VALIDATION_MATRIX.md). Inspect actual files, tests, worktree and the prior handoff. Stop on an unaccepted dependency. Preserve unrelated changes.

## 3. In scope

Threat review, controls verification, CI and builds, retention, cost and reliability drills, performance, operational runbooks, full acceptance and release report.

## 4. Out of scope

No production deployment, real sends, DNS or billing changes, purchases, production migrations, secret changes or destructive production operations.

## 5. Components and contracts

Release evidence binds revision, dependency lock, config schema, migrations, image digest, policy and ruleset versions, test environment, observed metrics, blockers and signed-off operator runbooks. Separate ready, blocked and unverified capabilities.

## 6. Ordered tasks

1. Repeat setup from a clean environment. Check lockfile, license and advisory reports, secret scanning, private authorization, migrations, configuration and container startup under least privilege.
2. Exercise input, rendering, outbound, model isolation, retention and removal controls. Audit each connector's current access, data minimization, cost ceilings and processor permissions.
3. Stress duplicates, backpressure, worker termination, provider failures, clock boundaries and publication contention. Measure latency, backlog, peak resource use, retry counts and spend.
4. Restore encrypted backup and WAL to an isolated target. Replay removals and reconcile source cursors, report snapshots, notification intents, audit rows and checksums before any network egress.
5. Walk the full owner journey with deterministic data and separately permitted live evidence. Publish internal test and deployment runbooks, rollback and recovery steps, residual blockers and explicit release decision.

## 7. Tests and commands

npm ci, npm run db:migrate, npm run test:security, npm run test:isolation, npm run test:evaluation, npm run test:recovery, npm run test:load, npm run test:e2e and approved npm run test:live scopes separately. Attach reports, restore timestamps and severity register.

Also run the [common checks](../TESTING.md) for changed components. These commands are proposed until R1 establishes them. Record actual commands, revisions, data classification and results. Do not count skipped, blocked or simulated checks as live proof.

## 8. Observable acceptance

| ID | Exercise | Required observation |
| --- | --- | --- |
| R9.1 | Run clean CI, build both processes, migrate isolated database and verify installed dependencies and config. | Pinned artifacts and migration checks documented. Any unresolved critical or high issue blocks release. |
| R9.2 | Run owner denial, malicious input, unauthorized destination, revoked provider and data withdrawal exercises. | No unauthorized disclosure, processing or unsafe side effect. Purge trace includes derivatives, history and restored data. |
| R9.3 | Race concurrent final reservations, inject unknown cost and simulate backlog with provider outage. | No overspend, unapproved request or retry loop. Measured healthy publication remains within agreed target, overload alerts and recovers. |
| R9.4 | Restore a backup offline, reclaim leases and reconcile deliveries with egress disabled. | Measured RPO/RTO meet approved objectives, no deleted data returns and duplicate side effects are prevented. |
| R9.5 | Trace ingestion through clustered evidence, research, challenge, selection, publication and browser history. Contrast live results with fixtures. | Every requirement has evidence or an explicit blocker. No fabricated live success, open mandatory gap or unresolved critical/high issue in a ready decision. |

Run deterministic positive, negative and empty journeys. Separately verify live coverage from at least two authorized demand platforms and the actual publication outcome. A legitimate zero day is valid. If no live candidate passes, label the positive path fixture-only. Do not claim live commercial qualification or wait for a quota. With fewer than two usable demand platforms, full live coverage remains blocked.

## 9. Security, privacy, cost and source policy

Use isolated test networks and sanitized fixtures. Never load test upstream providers. Scan locally unless sending dependencies or code is separately authorized. Keep backups and keys separate. No external contact.

## 10. Risks and unresolved questions

Approval, capacity, live cross-platform verification, compliance or recovery gaps can prevent release. Propose an isolated baseline of 10,000 items, 1,000 queued tasks, two workers, five concurrent readers and 30 minutes with p95 report reads under one second. Record hardware and deviations.

## 11. Human approval gates

Owner signs off measured objectives and release evidence. Production deployment, paid infrastructure, production changes and delivery require separate explicit authorization.

## 12. Definition of complete

All five acceptance rows and applicable regression checks pass with inspectable evidence in the [validation matrix](../VALIDATION_MATRIX.md). Review the diff, label live and fixture evidence separately, update the index, this roadmap, status, decisions and blockers. A missing mandatory result leaves this stage open. Stop at the gate.

## 13. Handoff

Deliver the release-readiness report, validated runbooks, environment checklist, known issues, go or no-go rationale and next owner action. Stop even if all checks pass.

## 14. Suggested five-hour window

| Elapsed time | Focus |
| --- | --- |
| 0–1 h | Rebuild and audit |
| 1–2 h | Test privacy and cost |
| 2–3 h | Measure load and failures |
| 3–4 h | Rehearse restore |
| 4–5 h | Write evidence-based release decision |

Use additional windows as needed. Reserve the end of each for verification, open risks and an exact resume point. Time elapsed never grants acceptance.

## 15. Expected change areas

`tests/security`, `tests/load`, `tests/recovery`, `tests/e2e`, `CI configuration`, `deployment manifests`, `docs/beacon/TESTING.md`, `docs/beacon/DEPLOYMENT.md`, `docs/beacon/RELEASE_READINESS.md`.

These are forecasts. Reconcile with the actual repository before editing.
