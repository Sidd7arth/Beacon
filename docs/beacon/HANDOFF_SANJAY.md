# Sanjay · product and integration

[Shared plan and file ownership](PARALLEL_WORK.md) · [Friend's progress](HANDOFF_FRIEND.md) · [Status](STATUS.md) · [Blockers](BLOCKERS.md)

You own problem analysis, market and commercial reasoning, selection, report content, dashboard and overall integration. Your friend owns adapters, worker, storage and operations. **A1 is complete offline.** Resume from [progress](#progress--a-writes-here) before requesting more work.

## Original A1 prompt · completed

> Work on Beacon as developer A. I explicitly request A1 only as standalone offline preparation while R2.5 remains blocked. Read AGENTS.md, the engineering contract, docs/beacon/PARALLEL_WORK.md, both handoffs, status, decisions, blockers, validation matrix, R2 and R3 plans, agent workflows, evaluation and testing guidance. Inspect Git status, branch and local changes. Summarize scope and checks. Implement and test the A1 assignment below in your paths only. Use synthetic data. Do not start the app, enable sources, call providers, change persistence, implement scoring or mark a roadmap accepted. Record results and exact resume point in HANDOFF_SANJAY.md. Stop after A1. No commit, push or deployment.

## A1 · test independence of customer accounts

**Scope** — offline preparation only. See [identity and clustering](AGENT_WORKFLOWS.md#identity-and-clustering), [R3.2](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) and the [demand gate](OPPORTUNITY_EVALUATION.md#qualification-before-ranking).

- Edit only `src/intelligence/independence/`, `tests/unit/product/` and this handoff for A1. Use strict TypeScript and current dependencies. Keep examples under tests. No migrations, matching model, text ingestion, production routing, shared schemas or changes to B's code.
- For a single supplied problem and segment, summarize independent firsthand incidents from **reviewed synthetic provenance**. Include revision ID, original platform family, incident and contributor references, firsthand status, duplicate links and withdrawal status. Use existing source identifiers. Keep unresolved identity explicit. Never identify a person by matching usernames across platforms.
- Return traceable supporting revision IDs, unique contributing platform families and reasons for exclusions or uncertainty. Do not select a candidate or infer payment. Count complete independent accounts together so unrelated platform and contributor counts cannot imply corroboration.
- Test `rev-demo-01` alone, a cross-post of the same incident, repeated reports by one contributor, separate incidents on the same platform, a second independent platform, ambiguous origin, YC strategic input and removal of the only corroborating revision. Verify stable results on replay and reordered inputs. Record the proposed input and output example below for B.
- Run `npm exec --offline -- vitest run tests/unit/product`, `npm run test:unit`, `npm run typecheck`, `npm run lint`, `npm run format:check` and `git diff --check`. Inspect new files as well. Follow [testing](TESTING.md) for applicable additional checks. Record any unrun checks. Synthetic accounts establish no real demand.

## Later integration responsibility

After receiving B's changes and handoff, compare the actual changed paths, resolve shared contract proposals and run the combined checks. Consolidate both agents' results into the [six central records](PARALLEL_WORK.md#handoff-and-integration-routine). Confirm that fixture outcomes never become live observations. Check B's redacted R2.5 evidence against [all five acceptance requirements](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md#8-observable-acceptance) before closing the stage. Stop for the next instruction.

## Progress · A writes here

| Field | Latest entry |
| --- | --- |
| Task, date, base and branch | A1 · 2026-12-28 IST · b267671 on feat/Sanjay |
| State and changed files | Completed [offline summarizer](../../src/intelligence/independence/index.ts), [synthetic tests](../../tests/unit/product/independence.test.ts) and this handoff. No runtime imports from the app or worker |
| Evidence for integration | A1 covers the synthetic independence cases in R3.2. No real demand, payment, model quality or source access demonstrated. R2.5 remains blocked and R3 remains unaccepted |
| Next action | When B1 is available and integration is requested, review B's handoff, compare the `rev-demo-01` input and failure states, rerun both suites and consolidate the central records. Keep live access and runtime wiring off |

### Local contract proposal for B

`summarizeIndependence` accepts one synthetic batch. Each account repeats the problem and segment so mismatches can be excluded. Use reviewed contributor and incident group IDs shared across the batch. Supply `null` for unknown platform, contributor, incident or firsthand status. Never derive identity from usernames or embedding similarity. B can use the revision ID without importing A's types.

Example input from the first fixture

```json
{
  "kind": "synthetic",
  "problemId": "reconciliation",
  "segmentId": "small-teams",
  "accounts": [
    {
      "problemId": "reconciliation",
      "segmentId": "small-teams",
      "revisionId": "rev-demo-01",
      "originalPlatform": "github",
      "contributorRef": "person-a",
      "incidentRef": "incident-a",
      "firsthand": true,
      "duplicateOf": null,
      "withdrawn": false
    }
  ]
}
```

Observed output

```json
{
  "kind": "synthetic",
  "problemId": "reconciliation",
  "segmentId": "small-teams",
  "supportingRevisionIds": ["rev-demo-01"],
  "platforms": ["github"],
  "exclusions": []
}
```

Exclusions carry a revision ID, reason and related revision ID where applicable. Identical replays collapse. A withdrawal wins over a stale copy in the same batch. Conflicting versions of one ID are withheld. The caller supplies a complete snapshot each time, including applicable withdrawals.

The function first finds two accounts that differ in contributor and incident, preferring a pair that also differs in platform. It then adds compatible accounts in revision ID order. This preserves a valid cross-platform pair even when the earliest report conflicts with both. The result is a conservative supporting set. It does not maximize total account count for larger overlapping groups. Pair search can take quadratic time, so review scaling before runtime use.

### Verification · Windows, Node 24.24.0, npm 11.21.3 offline

| Check | Observed result |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/product` | 21 passed |
| `npm run test:unit` | 32 passed across 3 files, including A1 |
| Additional in-memory Node check | Exhaustively compared 256 subsets of two platforms × two contributors × two incidents against all valid subsets. Counts, coverage, traceability and reversed replays passed |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed for both TypeScript targets, lint and worker/web production builds |
| `npm run format:check` | Failed on 46 unchanged files checked out with CRLF. Both new TypeScript files passed default Prettier. The same project paths passed with `--end-of-line auto`. No shared files reformatted |
| `git diff --check` and new file review | Passed. No changes to B's paths |
| Database, browser, live source and model checks | Not run. A1 is isolated from persistence, UI and providers |
