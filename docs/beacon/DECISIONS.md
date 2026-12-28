# Architecture and product decisions

## Parallel development handoff

The owner requested parallel work with credentials deferred. The [coordination plan](PARALLEL_WORK.md) proposes one writer per shared file, separate checkouts, isolated tests and a progress record per developer. Explicitly requested synthetic exercises may be developed independently. This planning change grants no source rights, paid usage, runtime activation or roadmap acceptance.

## R1 and R2 verification · 2026-12-27 IST

- **R1-E.** Validate the internal port before launching Next.js and enforce due time again when a worker claims a smoke check. The operator's configured origin remains authoritative.
- **R2-D.** [Migration 003](../../db/migrations/003_source_controls.sql) preserves prior checksums. It requires a nonblank approval reference and finite review dates. Only revocation can change an existing policy. Record a new higher revision to renew or change a scope. An audit entry contains the source and revision only. The worker cannot change the operator's enabled flag or cadence. Grant writes and ingestion serialize on the same source row.
- **R2-E.** Each run records the transport used. Existing evidence defaults to unverified and the diagnostic counts only live observations in the approved namespace. An injected Stack Exchange response always uses a fixture namespace. The diagnostic alone cannot certify replay or restart.
- **R2-F.** [Outbound requests](../../src/sources/transport.ts) use the fixed HTTPS origin, check all DNS answers at connection time, reject mixed or special-purpose answers and redirects, and bound decoded JSON to 1 MiB. The scheduler delays an eligible job until both cadence and provider holds permit it within the slot. An expired lease or deadline cannot advance the checkpoint.

## Roadmap 2 implementation record · 2026-12-26

- **R2-A.** The existing worker dispatches hourly using the Asia/Kolkata hour and PostgreSQL slot keys. Queue submission and source-run creation share a transaction. Source-run leases bound retries independently from pg-boss. Each page commits with a checkpoint and revision events under the active lease.
- **R2-B.** A source policy is versioned and operator-provisioned. The worker stores IDs, links and dates only for a current document-backed Stack Exchange grant. The other six registry entries have no transport. No automatic credentials, paid access, upstream calls or external transfers are enabled.
- **R2-C.** The metadata retention projection denies expired and revoked revisions immediately. Cleanup removes stored metadata and publishes an internal withdrawal event. A bounded replay window and by-ID reconciliation reduce gaps. The provider does not offer a frozen snapshot. See [operational limits and validation](ROADMAP-02-EVIDENCE.md).

## Roadmap 1 implementation record · 2026-12-26

- **R1-A.** The owner authorized R1 only. Implemented A01–A05 and A11 within foundation scope. Node 24.24.0 and npm 11.21.3 were installed locally because the workstation default was Node 22. No global change. [Manifest](../../package.json) pins Next.js 16.5.3, React 19.3.1, pg 8.23.1, pg-boss 12.43.0, Argon2 0.45.3 and Zod 4.6.7. TypeScript 6.0.3 matches the typescript-eslint 8.77.0 peer range below 6.1. Registry metadata and release dates were checked. Direct dependencies use MIT or Apache-2.0 licenses. npm audit reported zero known vulnerabilities at test time.
- **R1-B.** [Local Docker PostgreSQL](https://hub.docker.com/_/postgres) runs on an explicit loopback host port because a Docker-assigned port changed after restart. Dedicated migration, web and worker credentials stay separate. The [pg-boss constructor](https://pgboss.io/api/constructor) runs migrations only for the migration role. A transactional application outbox, short leased smoke claims and unique effect keys protect retries. pgvector remains a future prerequisite.
- **R1-C.** The operator provisions a local Argon2id verifier. The owner shell uses server-side sessions, matching Origin plus a required non-simple header without cross-origin allowances, throttling and audit records. [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying) remains loopback-only. The web launcher loads an optional role environment file directly because Next dev forwards Node flags to a child process. TLS browser tests use an ephemeral local certificate.
- **R1-D.** [Tests](ROADMAP-01-EVIDENCE.md) use real isolated PostgreSQL and a local browser. Provider behavior is a zero-spend guard and test double only. All later-stage design proposals remain unimplemented.

Recorded 2026-12-26. **Confirmed** means the owner specified that outcome. **Proposed** means a design choice for blueprint review. **Open** means evidence or separate approval is required before activation. This file records intent. [Status](STATUS.md) records what exists.

## Confirmed product decisions

| ID | Choice and reason | Consequence |
| --- | --- | --- |
| D01 | Clean, private, single-owner rebuild. [Reference notes](https://github.com/Sidd7arth/Demand-Finder/blob/ddb6587de161112613c26b287914f1bcd1e87583/replit.md) inform the workflow only. | Discard assumptions about unauthenticated access, fixed output, collection methods and preference for no competitors. Preserve the reference. |
| D02 | All sectors and capital levels. Show commercial potential, bootstrap feasibility and personal fit. | Three ranking views share the same eligibility checks. Owner profile remains private. |
| D03 | Strict commercial verification supersedes softer interpretations of the pack. | Two independent demand platforms plus spending or credible purchase intent. Applies before scoring can qualify a candidate, even for YC-led research. |
| D04 | Original seven platforms first. Expand later. | Gate every operation independently. No substitute source for unavailable access. One live source can prove ingestion, two demand platforms are needed for qualification. |
| D05 | Local, hosted and hybrid AI with provider and model per agent. | Separate embeddings, inference, research and finance. Coding model selection conveys no deployed API access. |
| D06 | Hourly orchestration subject to cadence and daily 10:00 Asia/Kolkata publication. | Zero to five, no unchanged repeats. Independent challenge and no quota relaxation. |
| D07 | Documentation only in this work window. Nine sequential gates. | The approved planning brief authorizes drafting. Blueprint acceptance, implementation requests and eventual deployment are separate. |

## Proposed engineering decisions

| ID | Recommendation and alternative considered | Reason, trade-off and verification |
| --- | --- | --- |
| A01 | One modular TypeScript application with separate Next.js web and worker processes. Considered separate microservices. | Shared types, simpler transactions and fewer deployments. Isolate worker crashes and confirm browser traffic cannot stall jobs. Revisit on measured contention. |
| A02 | Node 24 LTS, React App Router, strict schemas and SQL repositories. Considered a separate SPA and API or generated ORM. | Minimal duplicate contracts and explicit locking and vector SQL. Requires reviewed SQL migrations, parameterization and integration tests. |
| A03 | PostgreSQL 17 and pgvector with exact cosine comparison first. Considered a separate vector service or immediate HNSW. | Retain policy, vectors and provenance in one transaction. Verify extension rights and measure search latency, recall and dimension support before indexing. |
| A04 | pg-boss plus application outbox, leases and database uniqueness. Considered Redis/BullMQ and in-process cron. | Avoid extra infrastructure and cross-store writes. Shared database capacity requires monitoring. Prove crash recovery and reconciliation independently of queue behavior. |
| A05 | Operator-provisioned single-owner verifier, Argon2id and revocable server sessions. Considered hosted identity. | Avoid account creation and new processors. Operator manages recovery. Check maintained library, private access and session controls before exposure. |
| A06 | Current evidence checks at freeze and release, separate removable evidence from historical decisions. | Historical snapshots remain reproducible to the extent legally permitted. Erasure wins over fidelity. Exercise post-restore withdrawal. |
| A07 | [Evaluation v1](OPPORTUNITY_EVALUATION.md) uses the pack's commercial weights and proposed evidence rubric with 70/65 thresholds, Overall initial mode. | Balances comparability with three views. One saved mode governs the daily limit. Review weights, freshness, balanced classes and profile rules before enabling. |
| A08 | [Scheduling proposal](SCHEDULING_AND_PUBLICATION.md) freezes at 09:45, targets release at 10:00, catches up by date. | Prioritize a stable cutoff. Late research waits. Mark missed evidence honestly and distinguish low coverage from a valid empty review. |
| A09 | Versioned inference routes, provider adapters, zero paid allowance until approved. | Local hardware can constrain quality. Hosted processing introduces rights and cost checks. Never switch implicitly. Verify every configured route. |
| A10 | Always-on supervised Linux processes and private PostgreSQL. Local services or optional containers for development. | Request-only hosting lacks a continuously available worker. No cloud vendor chosen. Validate capacity, recovery and spend in R9. |
| A11 | Vitest, disposable real PostgreSQL and Playwright with deterministic clocks. | Isolate routine CI from paid services. Keep separately authorized live checks visible and blocked when unavailable. |

## Reconciliation and open decisions

The [supplied pack](../Beacon_Codex_Roadmap_Execution_Pack.md) remains at its existing path. The [index](ROADMAP_INDEX.md) chooses the README's R7 filename over the variant in the prompt. No duplicate pack, second hourly scheduler or second R7 file. The [interview brief](BLUEPRINT_PLANNING_BRIEF.md) records planning history. Use this log and the linked specifications for future changes.

Open choices include exact dependency pins and licensing checks, runtime models, search and market licenses, approved budgets, database host, production deployment provider and notification channels. See [blockers](BLOCKERS.md). The implementation agent must show the specific evidence and impacts before a protected change.

## Technical references

Official material reviewed on 2026-12-26. These are feasibility checks, not installed-version or security guarantees. Recheck supported versions, compatibility, release activity, license and advisories before adding each dependency.

- [Node release status](https://nodejs.org/en/about/previous-releases), [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) and [deployment targets](https://nextjs.org/docs/app/getting-started/deploying) support the proposed Node server direction. [React](https://react.dev/learn), [TypeScript strict settings](https://www.typescriptlang.org/tsconfig/strict.html) and [Zod](https://zod.dev/) cover UI, types and runtime inputs.
- [PostgreSQL support](https://www.postgresql.org/support/versioning/), [node-postgres transactions](https://node-postgres.com/features/transactions) and [pgvector](https://github.com/pgvector/pgvector) inform persistence. Keep a transaction on one client and verify extension availability per database.
- [pg-boss requirements](https://github.com/timgit/pg-boss), [queue policies](https://pgboss.io/api/queues) and [schedule recovery](https://pgboss.io/api/scheduling#catch-up-after-an-outage) inform R1 and R7. A catch-up invocation can represent multiple missed dates.
- [Next.js authentication](https://nextjs.org/docs/app/guides/authentication), [Argon2 binding candidate](https://github.com/ranisalt/node-argon2) and [security controls](SECURITY_COST_RELIABILITY.md) inform server-side checks. No library has been installed.
- [Docker Compose](https://docs.docker.com/compose/) is an optional local orchestration candidate. Confirm local licensing and host support. [Toolchain references](TESTING.md) and [provider references](SOURCE_POLICY_MATRIX.md) cover the remaining proposals.
