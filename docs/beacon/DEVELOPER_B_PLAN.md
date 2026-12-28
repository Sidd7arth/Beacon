# Developer B · offline work from B2 through B6

**Start with B3.** The [platform handoff at 4530adc](https://github.com/Sidd7arth/Beacon/blob/4530adc2b8f4ead4e13dd418dd74603508afaced/docs/beacon/HANDOFF_FRIEND.md) and code on `feat/beacon-platform` already cover exact retrieval as B2. This plan follows that numbering as of 28 December 2026. Inference validation is B3 and bounded execution is B4.

| Assignment | Dependency | Deliverable | State at this review |
| --- | --- | --- | --- |
| B1 | Foundation | Route and embedding validators | Reported complete offline at `42c4de5` |
| [B2](#b2) | B1 | Exact cosine neighbors with current permissions | Reported complete offline at `4530adc` |
| [B3](#b3) | B1 | Validate cited inference proposals against a trusted snapshot | Next independent task |
| [B4](#b4) | B1 and B3 | Simulate bounded inference and embedding attempts | Planned |
| [B5](#b5) | B2 and B4 | Withdraw dependent results and plan safe recomputation | Planned |
| [B6](#b6) | B1–B5 | Reproducible platform evaluation and failure report | Planned |

These assignments prepare parts of [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) while [R2.5](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) is blocked. No live access, model, pgvector installation, money or A-side implementation is needed. Passing these exercises leaves both roadmap gates open. No joint integration is required to start B3.

## Give this to B’s coding agent

Copy the paragraph below into the agent running in **B’s checkout**. Its first task is B3. For subsequent sessions replace B3 with the single assignment being requested.

> Work on Beacon as Developer B. I explicitly request B3 only as isolated offline preparation while R2.5 is blocked. Stay on my platform branch. Fetch `feat/Sanjay` from origin and read `git show origin/feat/Sanjay:docs/beacon/DEVELOPER_B_PLAN.md`. Follow its start checks, the B3 section, verification and handoff instructions. Read my local `docs/beacon/HANDOFF_FRIEND.md` as the progress record. Inspect the actual implementation and preserve existing work. Use synthetic inputs and injected fakes only. Run the checks, update my handoff with results and the exact next step, then stop. Do not merge, switch branches, commit, push, start services, activate providers or change permissions, persistence or shared files.

### Start checks

Run these commands from B’s repository root. Fetch updates the remote-tracking ref without changing the checked-out files.

```sh
git status --short --branch
git rev-parse HEAD
git fetch origin feat/Sanjay:refs/remotes/origin/feat/Sanjay
git rev-parse origin/feat/Sanjay
git show origin/feat/Sanjay:docs/beacon/DEVELOPER_B_PLAN.md
git show origin/feat/Sanjay:docs/beacon/PARALLEL_WORK.md
git show origin/feat/Sanjay:docs/beacon/HANDOFF_SANJAY.md
git log -3 --oneline -- docs/beacon/HANDOFF_FRIEND.md
node --version
npm --version
```

1. Confirm the branch and B’s latest work. At the reviewed revision B’s checkout lacks the shared planning commit. Use `git show` for A’s files and read B’s handoff **from B’s working tree**. The copy of B’s handoff on Sanjay’s branch predates B1. Never replace it on B’s branch with that copy. If progress moved on, preserve completed work and report any conflict with the requested assignment.
2. Follow local `AGENTS.md`, nested instructions and the [engineering contract](ENGINEERING_CONTRACT.md). Read the required planning set, including [workflows](AGENT_WORKFLOWS.md), [limits](SECURITY_COST_RELIABILITY.md), [data lifecycle](DATA_MODEL.md), [blockers](BLOCKERS.md), [validation](VALIDATION_MATRIX.md) and [testing](TESTING.md). Inspect the manifest, environment example, existing modules and tests. Do not print credentials. Summarize scope, dependencies and intended tests before coding.
3. Record task, date in IST, platform branch and base SHA, plan SHA, intended files and blocker in B’s handoff. Run the existing platform tests first. If an expected module is absent, inspect the branch and history before writing a replacement. Distinguish pre-existing failures from changes made here.
4. Use Node 24, npm 11 and existing strict TypeScript, Zod and Vitest. Keep implementation in the specified B directories, synthetic data and fakes in `tests/unit/platform/`, and documentation changes in `docs/beacon/HANDOFF_FRIEND.md`. Keep private APIs local. Propose shared changes to A in the handoff. Use the [parallel ownership rules](PARALLEL_WORK.md).

**Boundary for every assignment.** Keep modules out of runtime entry points. No provider SDKs, network transports, model downloads, Docker, live sources, queues, storage writes, migrations, environment edits, new dependencies or changes to A’s code. Leave the GitHub connector repair and source permissions alone. A placeholder flag grants nothing. Use a synthetic policy supplied separately from untrusted responses. Preserve zero spending, deny unknown rights and prohibit automatic fallback. Never execute text from evidence or model output. Keep identifiers and safe reason codes in diagnostics. Exclude raw text, vectors, payloads, secrets and private identities from logs.

<a id="b2"></a>
## B2 · exact vector retrieval and withdrawal checks

**Already implemented.** Use this section to understand and verify the dependency. If B2 review is requested, compare [retrieval](https://github.com/Sidd7arth/Beacon/blob/4530adc2b8f4ead4e13dd418dd74603508afaced/src/storage/retrieval/index.ts) with [its tests](https://github.com/Sidd7arth/Beacon/blob/4530adc2b8f4ead4e13dd418dd74603508afaced/tests/unit/platform/retrieval.test.ts). B recorded 19 focused and 73 total platform tests passing. Those counts overlap and come from B’s handoff.

- `retrieveNeighbors({ queryId, nowMs, batch, permissions, limit })` accepts B1’s synthetic embedding batch. Each trusted permission supplies `id`, `allowRetrieval`, `withdrawn` and `expiresAtMs`. Maximum 128 items. Limit 1–10, default 10.
- Require an eligible query. Exclude the query, inaccessible candidates and mismatched spaces before ranking. Space equality covers provider, model, version, preprocessing and dimensions. Rank by descending exact cosine similarity, break ties by ascending ID, then truncate. An empty eligible set is valid.
- Recheck `rev-demo-01` with `[0.6, 0.8]` against `rev-demo-02` with `[0, 1]` and `rev-demo-03` with `[1, 0]` in one space. Expect approximately 0.8 then 0.6. With limit one, withdrawing 02 promotes 03. Withdrawing the query blocks the read. Verify expiry at equality, duplicate IDs, missing rights, malformed dimensions, zero vectors, ties and extreme finite magnitudes.
- Run `npm exec --offline -- vitest run tests/unit/platform/retrieval.test.ts`. B2 rereads supplied rights. B5 addresses stale snapshots and dependent artifacts. A4 owns contextual matching and human review. Similarity never establishes identity, demand or a merge.

<a id="b3"></a>
## B3 · validate structured inference proposals

**First change.** Write a failing test under `tests/unit/platform/inference.test.ts` for a real quote presented at the wrong offset. Implement a pure validator under `src/providers/inference/`. Reuse [B1’s checkRoute](https://github.com/Sidd7arth/Beacon/blob/4530adc2b8f4ead4e13dd418dd74603508afaced/src/providers/validation/index.ts). Leave `validateEmbeddings` and `embeddingBatch` compatible. No dispatch in B3.

### Proposed local contract

- Accept a trusted request snapshot, current B1 context and an unknown response separately. Limit v1 to one revision per extraction. Bind the request to agent, operation `inference`, assignment identity, schema revision, request ID, ordered input ID, A2 fingerprint and exact normalized text. The trusted side supplies text and fingerprint. Do not trim or normalize again. Check the route at receipt and match it to dispatch. Block withdrawn, expired, replaced, unauthorized or mismatched inputs even after a previous success.
- Parse a strict envelope containing `requestId`, `schemaVersion`, `provider`, `model`, `version`, `finishStatus`, `usage`, `confidence` and `proposal`. Use a pinned fixture version such as `extraction-v1`. Only a complete result can supply a proposal. Handle refusal and truncation with a safe pending reason. Require nonnegative integer usage counts or explicit `null` for unknown. Confidence is finite in [0, 1] or `null` and stays separate from measured accuracy.
- Match A3’s private proposal shape below. Allowed signals are `pain`, `request`, `workaround`, `comparison`, `neutral` and `unknown`. Perspectives are `firsthand`, `hearsay`, `speculation`, `promotion` and `unclear`. Only `actor`, `job`, `context`, `barrier`, `consequence`, `workaround` and `buyingStatement` are allowed as field keys. Require at least one cited field for a proposal. Represent abstention separately. Omit unavailable fields and derive `missingFields` outside the proposal.
- Require integer UTF-16 offsets with an inclusive start and exclusive end, nonblank quote of at most 2,048 code units, valid bounds and exact equality to `normalizedText.slice(start, end)`. Verify allowed boundaries from trusted A2 metadata or a fixture resolver if provided. Do not infer semantic correctness from matching text. A2 rechecks original spans and A3 checks labels, meaning and completeness at integration.
- Return a discriminated synthetic result with the proposal and separate metadata, an explicit abstention, or a blocked reason. Propagate B1 denials. Use stable codes for schema, identity and citation failures. Invalid responses return no partial assertions. No extra commands, tool calls, URLs as output fields, free-form prices or source-selected policy changes.

**Integration example.** For A2 `synthetic-text-v1` with `kind: "synthetic"`, `revisionId: "rev-demo-01"`, `format: "plain"`, `withdrawn: false` and the exact text `We cannot export invoices because the API times out.`, the inner A3 proposal is

```json
{
  "revisionId": "rev-demo-01",
  "fingerprint": "ad0373f5beb1ca22f95377de570ca29e237dbde160a90c22caebf14e6972f1dd",
  "signal": "pain",
  "perspective": "firsthand",
  "fields": {
    "actor": { "start": 0, "end": 2, "quote": "We" },
    "job": { "start": 10, "end": 25, "quote": "export invoices" },
    "barrier": { "start": 34, "end": 51, "quote": "the API times out" }
  }
}
```

**Prove before stopping.** Cover the valid example, omitted optional fields, abstention, stale ID or fingerprint, mismatched model or schema, wrong quote or range, invalid confidence, extra fields, truncation, refusal, malicious instructions, expiry and withdrawal during a request. Changing the job start from 10 to 11 with the same quote must block the response, for example `{"state":"blocked","reason":"quote_mismatch"}`. Record one successful envelope and one redacted failure. A will later pass only the inner proposal to `verifyProblemProposal`. Stop after B3.

<a id="b4"></a>
## B4 · bounded provider execution with injected fakes

**Start after B3.** Use `src/providers/execution/` and `tests/unit/platform/execution.test.ts`. Begin with a denied hosted transfer and assert **zero** fake calls. Inject a fake clock, deterministic jitter, delay, transport, rights reader and an attempt journal. Keep fake implementations in tests.

1. Accept one explicitly assigned inference or embedding task with immutable revision IDs, fingerprints, schema and model versions, policy revision, configuration revision, stage, trace and remaining limits. Use a stable work key for replay and a distinct attempt ID per try. Replaying a completed eligible task must avoid another call. Revalidate current access before serving a cached result.
2. Before every dispatch run `checkRoute`, check limits and reserve one attempt exactly once. B1 accepts only `maximumMinor: 0`. Deny unknown or positive maximum cost. Separate the last admitted attempt from the balance for future attempts. A valid response on the last allowed call must still pass receipt checks, while a retry with no calls left must fail. Keep a test for this B1 boundary.
3. Apply the earliest caller, stage and per-call deadline. Use the [documented ceilings](SECURITY_COST_RELIABILITY.md) or tighter inputs. At most three model attempts per stage including prior attempts, 180 seconds per stage, 60 seconds per model call, 4,096 generated tokens per call and 2 MiB decoded response. Inject time for timeout and cancellation. Ignore late results. Never wait on real timers in these fixtures.
4. Retry only safe, transient, idempotent failures within all remaining limits. Simulate jitter around 5 and 30 seconds and honor later retry or quota hints. No retry on denied permission, invalid credentials, changed route or unsafe input. At most one schema repair within the same attempt ceiling. An ambiguous completion stays pending for reconciliation. Never repeat a possibly charged operation blindly.
5. Re-read policy, route and input eligibility before accepting the response. Use B3 for inference and B1 `validateEmbeddings` for embeddings. Keep unknown usage unknown. Settle each attempt once. Return safe attempt counts, elapsed time, usage state and final disposition. Preserve B1’s blocked reason and prevent route substitution.

**Prove before stopping.** Cover local, hosted and mixed assignments, denied transfer, missing credentials, budget exhaustion, transient recovery, a retry time beyond deadline, hung and late responses, malformed output, duplicate completion, revoked access and a model change in flight. Verify exact call counts and journal entries. A failure for one key must leave unrelated work usable. Record the outcome table and the limits exercised. Stop after B4.

<a id="b5"></a>
## B5 · invalidate dependent results and plan reprocessing

**Start after B2 and B4.** Use `src/storage/invalidation/` and `tests/unit/platform/invalidation.test.ts`. First reproduce an old cached neighbor list returning a withdrawn ID in a deliberately stale fixture. The B5 read path must reject that reuse before any new work runs.

1. Model a bounded synthetic snapshot of revision IDs, fingerprints, policy generations, expiry times, embedding spaces, derived artifact IDs and directed dependencies. Use opaque IDs for A-owned statements, clusters, drafts and research intents. Include cache and in-flight work keys. Reject ambiguous IDs, malformed edges and conflicting event retries. Define how cycles or missing state fail closed.
2. Accept a withdrawal, expiry, permission revocation, correction or processor version change with an event ID and generation. Recheck trusted current state on reads and at late completion. An older snapshot or duplicate delivery cannot restore access. Keep an explicit in-memory tombstone or generation guard. Do not claim a durable purge.
3. Identify affected descendants exactly once, including shared descendants. Invalidate the old result even when another parent remains eligible. Remove blocked vectors and excerpts from the readable projection. Return minimal IDs and reason codes for invalidation, cancelled work and pending recomputation. No withdrawn content in results, logs or queued payloads.
4. Recompute only from still-permitted inputs. Re-run B2 with fresh permissions before truncating results. A withdrawn query blocks retrieval. A withdrawn neighbor can expose the next eligible match. A change of provider, model, version, preprocessing or dimensions requires a compatible new embedding. Keep unaffected spaces and independent work unchanged.
5. Key recomputation by affected inputs and current revisions of policy, processor and schema. Replaying the event produces no extra intent. Retain an explicit blocked outcome if no permitted source remains. Leave canonical membership, candidate lineage and eligibility decisions to A4/A5.

**Prove before stopping.** Build two independent fixture groups plus a descendant with two parents. Withdraw `rev-demo-02` after retrieval and before a late fake response. Assert that the stale response cannot repopulate the cache, 03 replaces 02 for query 01, affected work is retired once and the second group is unchanged. Replay the event, reverse input order, then withdraw 01. Test equal-time expiry, correction and mixed-space reprocessing separately. Record the before/after ID sets and outstanding durable deletion work. Stop after B5.

<a id="b6"></a>
## B6 · end-to-end offline platform evaluation

**Start after B1–B5.** Use `tests/unit/platform/evaluation/` for a labeled fixture set, deterministic report generator and Vitest assertions. Keep this harness outside runtime. First write expected decisions and a versioned dataset digest before evaluating. Keep development examples, `rev-demo-01` and A6’s `freight-v1` out of measured examples. Reuse those only for separate compatibility checks.

| Exercise | Evidence to capture |
| --- | --- |
| B1 routing → B4 dispatch | For each mode compare allow/deny labels with actual fake call counts. Include a denied member of a batch and an unavailable assignment |
| B3 inference → B4 receipt | Count supported proposals, explicit abstentions, rejected fabrications, wrong identity, truncation and withdrawal after dispatch |
| B1 embeddings → B2 retrieval | Compare ordered neighbor IDs with independently specified answers. Include ties, a conflicting job, inaccessible nearest match, mixed spaces, invalid vectors and an empty result |
| B4 attempt limits | Check final state, elapsed synthetic time, attempt IDs, charges reserved and settled, late results, retry exhaustion and idempotent replay |
| B5 dependency lifecycle | Compare expected and actual invalidated, retained and requeued IDs. Check stale reads, delayed completions, duplicate removals and isolation of unrelated work |

- Exercise the actual B modules together using scripted fake outputs. Keep expected labels separate from inputs. Repeat the run and permute input order where order has no meaning. Ordered provider responses must still match request order.
- Report dataset version, route and schema revisions, language where text is evaluated, sample sizes, confusion counts, abstentions, false accepts, false rejects and missed IDs. For retrieval report exact ordered matches and precision/recall at the chosen limit. State denominators, separate empty truth sets and use `null` for undefined ratios. Distinguish blocked inputs from an eligible query with no matches.
- Fail a test on any forbidden dispatch, unauthorized result reuse, mixed-space comparison, duplicate settlement, unbounded retry or unexpected side effect. Include a test that a deliberately wrong prediction changes the metrics. Keep the machine-readable report deterministic and free of source text and credentials.
- Record the standalone report command, observed results, limitations and exact replay cases for A. These measurements describe the synthetic contracts only. A6 separately evaluates problem intelligence. Stop after B6 and hand off for joint review.

## Verification and handoff for every assignment

Run the focused test file or directory, then the common checks below. The first line targets B3. Substitute `execution.test.ts`, `invalidation.test.ts` or `evaluation` for the requested assignment. For B2 use its existing retrieval test.

```sh
npm exec --offline -- vitest run tests/unit/platform/inference.test.ts
npm exec --offline -- vitest run tests/unit/platform
npm run test:unit
npm run typecheck
npm run lint
npm run format:check
npm run build
git diff --check
git status --short --branch --untracked-files=all
```

Inspect tracked and new files, local links, accidental secrets and unexpected runtime imports. A clean `git diff --check` alone skips untracked files. If formatting fails, compare `git ls-files --eol` and run scoped Prettier on the changed TypeScript. Report the original result and avoid unrelated line-ending edits. Database, browser, real model and live tests are outside these isolated changes. Record unrun checks and why. No standalone `test:evaluation` package script is assumed.

**Prepend this record to B’s local handoff**, preserving earlier results and pending integration notes. Only A consolidates the six central records during integration.

```text
Task and state, date in IST, platform branch, base SHA, plan SHA
Files changed and prerequisites verified
Proposed local API version, synthetic example, blocked reason and replay behavior
Commands, environment, observed counts, failures and unrun checks
What is simulated, what remains blocked and any proposed shared changes
Exact next task, first test to write and outstanding integration cases for A
```

### Joint checks for A and B when requested

- Compare both branches and B’s actual updated handoff first. Review the separate GitHub connector changes independently. Keep permissions closed. Preserve both handoffs when resolving shared planning history.
- Pass B3’s inner example through A2 and A3. Recheck the raw citation and reject a semantically wrong quote even when the offsets match. Compare B2 suggestions with A4 using a duplicate incident, a conflicting job and an independent account. Check that a reviewed merge still respects A1 provenance.
- Replay B5 removal through A4 and A5. Retire stale drafts and dependent work, then compare the independent A6 and B6 reports. Keep YC strategic references at zero demand votes. Initial research never qualifies an opportunity.
- Track partial R3.1–R3.5 evidence separately from [R2.5 live verification](ROADMAP-02-EVIDENCE.md). Permission for source text and model processing, an approved route, pgvector, durable deletion and real queue recovery remain open. Stop for explicit integration or live authorization.
