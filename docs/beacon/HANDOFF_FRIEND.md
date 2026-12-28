# Friend · platform and integrations

[Shared plan and file ownership](PARALLEL_WORK.md) · [Sanjay's progress](HANDOFF_SANJAY.md) · [Status](STATUS.md) · [Blockers](BLOCKERS.md)

You own source access and later API setup, model and research adapters, worker jobs, migrations, operational APIs, recovery and security testing. Sanjay owns product logic, UI, shared files and integration. Start with B1 in your own checkout. A1 can proceed independently. No credentials are needed.

## Copy this into your coding agent

> Work on Beacon as developer B. I explicitly request B1 only as standalone offline preparation while R2.5 remains blocked. Read AGENTS.md, the engineering contract, docs/beacon/PARALLEL_WORK.md, both handoffs, status, decisions, blockers, validation matrix, R2 and R3 plans, agent workflows and testing guidance. Inspect Git status, branch, baseline and local placeholder changes without printing secrets. Summarize scope and checks. Implement and test the B1 assignment below in your paths only. Use synthetic inputs and injected fakes. Do not start the app, change source permissions, call a network service, activate models, change persistence or mark a roadmap accepted. Update HANDOFF_FRIEND.md with results and exact resume point. Stop after B1. No commit, push or deployment.

## B1 · test model routing and embedding validation

**Starting state** — assigned, unstarted. The first task is deliberately independent of actual API adapters and PostgreSQL. See [provider interfaces](AGENT_WORKFLOWS.md#provider-interfaces) and [R3.4](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md).

- Edit only `src/providers/validation/`, `tests/unit/platform/` and this handoff. Use strict TypeScript and existing Zod. Keep the functions pure. Keep fake transports and sample data in tests. Do not edit `src/policy.ts`, worker startup, shared config, migrations, dependency files or environment files.
- Validate an explicit per-agent assignment for local-only, hosted-only and hybrid modes. Check the operation's processing and transfer permissions, route availability, expiry, model revision and budget before a fake dispatch. Deny missing or incompatible assignments with a typed reason. Require a separate embedding assignment. No fallback or real model client.
- Validate synthetic embedding results against ordered input IDs, expected provider, model, version, preprocessing and dimensions. Reject missing, extra, duplicate or reordered IDs, non-finite values, zero vectors, wrong dimensions and mixed spaces. Ensure malformed input cannot create a verified observation.
- Demonstrate one permitted synthetic response, a denied hosted transfer with zero fake calls, an absent route and invalid vector cases. Keep the passing case labeled synthetic. Use `rev-demo-01` for the first example. Record proposed fields, failure codes and a small synthetic result below so A can review them.
- Run `npm exec --offline -- vitest run tests/unit/platform`, `npm run test:unit`, `npm run typecheck`, `npm run lint`, `npm run format:check` and `git diff --check`. Inspect new files as well. Follow [testing](TESTING.md) for applicable additional checks. Record any unrun checks. B1 cannot prove a live model route or fulfill all of R3.4.

## Later responsibility · R2.5

When separately requested, review the actual permissions and [live procedure](ROADMAP-02-EVIDENCE.md#activation-and-live-verification). Inspect how any placeholder is used before runtime. Keep unsupported access blocked. A private approval record must cover purpose, permitted fields, attribution, request limits, retention, removal and backups. Check text processing and model rights separately for R3. Supply only redacted counts, scope description, checkpoint and replay/restart evidence to A. Do not paste keys, connection strings, source payloads or agreement text here.

## Progress · B writes here

Keep the latest resume point first and preserve earlier evidence. Replace the initial entry when work starts.

| Field | Latest entry |
| --- | --- |
| Task, date, base and branch | B1 planned against a37fad5. Actual checkout to verify |
| State and changed files | Unstarted. No runtime changes |
| Commands and outcomes | No B1 tests run |
| Synthetic, local and live evidence | None for B1. R2.5 remains blocked |
| Contract proposal or feedback to A | No shared dependency for B1 |
| Decisions, blockers and central document updates for A | Keys deferred. No grant or model approval recorded in the baseline |
| Next action | Inspect local changes, then write the denied-transfer test |
