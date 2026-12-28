# Sanjay · product and integration

[Shared plan and file ownership](PARALLEL_WORK.md) · [Friend's progress](HANDOFF_FRIEND.md) · [Status](STATUS.md) · [Blockers](BLOCKERS.md)

You own problem analysis, market and commercial reasoning, selection, report content, dashboard and overall integration. Your friend owns adapters, worker, storage and operations. Start with A1 in your checkout. No dependency on B1 or live data.

## Copy this into your coding agent

> Work on Beacon as developer A. I explicitly request A1 only as standalone offline preparation while R2.5 remains blocked. Read AGENTS.md, the engineering contract, docs/beacon/PARALLEL_WORK.md, both handoffs, status, decisions, blockers, validation matrix, R2 and R3 plans, agent workflows, evaluation and testing guidance. Inspect Git status, branch and local changes. Summarize scope and checks. Implement and test the A1 assignment below in your paths only. Use synthetic data. Do not start the app, enable sources, call providers, change persistence, implement scoring or mark a roadmap accepted. Record results and exact resume point in HANDOFF_SANJAY.md. Stop after A1. No commit, push or deployment.

## A1 · test independence of customer accounts

**Starting state** — assigned, unstarted. See [identity and clustering](AGENT_WORKFLOWS.md#identity-and-clustering), [R3.2](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) and the [demand gate](OPPORTUNITY_EVALUATION.md#qualification-before-ranking).

- Edit only `src/intelligence/independence/`, `tests/unit/product/` and this handoff for A1. Use strict TypeScript and current dependencies. Keep examples under tests. No migrations, matching model, text ingestion, production routing, shared schemas or changes to B's code.
- For a single supplied problem and segment, summarize independent firsthand incidents from **reviewed synthetic provenance**. Include revision ID, original platform family, incident and contributor references, firsthand status, duplicate links and withdrawal status. Use existing source identifiers. Keep unresolved identity explicit. Never identify a person by matching usernames across platforms.
- Return traceable supporting revision IDs, unique contributing platform families and reasons for exclusions or uncertainty. Do not select a candidate or infer payment. Count complete independent accounts together so unrelated platform and contributor counts cannot imply corroboration.
- Test `rev-demo-01` alone, a cross-post of the same incident, repeated reports by one contributor, separate incidents on the same platform, a second independent platform, ambiguous origin, YC strategic input and removal of the only corroborating revision. Verify stable results on replay and reordered inputs. Record the proposed input and output example below for B.
- Run `npm exec --offline -- vitest run tests/unit/product`, `npm run test:unit`, `npm run typecheck`, `npm run lint`, `npm run format:check` and `git diff --check`. Inspect new files as well. Follow [testing](TESTING.md) for applicable additional checks. Record any unrun checks. Synthetic accounts establish no real demand.

## Later integration responsibility

After receiving B's changes and handoff, compare the actual changed paths, resolve shared contract proposals and run the combined checks. Consolidate both agents' results into the [six central records](PARALLEL_WORK.md#handoff-and-integration-routine). Confirm that fixture outcomes never become live observations. Check B's redacted R2.5 evidence against [all five acceptance requirements](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md#8-observable-acceptance) before closing the stage. Stop for the next instruction.

## Progress · A writes here

Keep the latest resume point first and preserve earlier evidence. Replace the initial entry when work starts.

| Field | Latest entry |
| --- | --- |
| Task, date, base and branch | A1 planned against a37fad5 on feat/Sanjay |
| State and changed files | Unstarted. No runtime changes |
| Commands and outcomes | No A1 tests run |
| Synthetic, local and live evidence | None for A1. R2.5 remains blocked |
| Contract proposal or feedback to B | No shared dependency for A1 |
| Decisions, blockers and central document updates | Review both handoffs when integrating. Preserve R2.5 and R3 prerequisites |
| Next action | Inspect local changes, then write the cross-post and independent incident tests |
