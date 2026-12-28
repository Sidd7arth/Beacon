# Developer B · platform handoff

## B6 · offline platform evaluation · 28 December 2026 IST

**Complete offline.** Local `feat/beacon-platform` and remote `feat/Siddhu` started at `3496cdc8f4ce901bd62ba9ec912fec64aac19259`. Fetched the [B6 plan](https://github.com/Sidd7arth/Beacon/blob/78a46d406e186b25169c2772a2989a61ec5f40fd/docs/beacon/DEVELOPER_B_PLAN.md#b6) from `origin/feat/Sanjay` without switching branches or merging. [PR #3](https://github.com/Sidd7arth/Beacon/pull/3) merged B5 into `main` at `2d5bdd1` during this window. B1–B5 are present and all 256 platform tests passed before changes. Scope is the [evaluation directory](../../tests/unit/platform/evaluation/) and this handoff. R2.5 and durable deletion remain open.

### Reproduce the synthetic report

From the repository root with Node 24 and installed dependencies, run `node tests/unit/platform/evaluation/report.ts` for JSON on stdout. The [report](../../tests/unit/platform/evaluation/report.ts) checks the [pinned dataset](../../tests/unit/platform/evaluation/dataset.ts) before running the [scripted exercises](../../tests/unit/platform/evaluation/exercise.ts). The [inputs](../../tests/unit/platform/evaluation/inputs.ts) and [independent labels](../../tests/unit/platform/evaluation/labels.ts) were fixed before evaluation. [Vitest assertions](../../tests/unit/platform/evaluation/evaluation.test.ts) also verify reordered inputs, deliberate prediction mistakes and side-effect guards. No package script or shared contract changed.

- Dataset `kiln-v1`, English (`en`), route `kiln-r7`, policy `kiln-p3`, model `kiln-m2`, schemas `extraction-v1` and `embedding-v1`. SHA-256 of the serialized inputs and labels is `eb7a6ff0928f048a6b60ba92c762a23be99f974432dfaf984123b8af80b3186e`.
- Two standalone runs produced identical JSON. SHA-256 after normalizing to LF and excluding the final newline is `d9477f65854bc6483a0f457786c7e36e23730e71ea2228369eba428b25d7d1a9`. The permutation check preserves ordered provider responses. The report omits source text, vectors and credentials.
- The 28 scenarios below measure scripted contracts only. Development examples, the earlier demo revision and A6's dataset were excluded. The relevance check reuses one retrieval scenario. These results establish neither model accuracy nor customer demand.

| Exercise | Observed outcome |
| --- | --- |
| B1 → B4 dispatch, 8 | True allows / true denials were 1/1 local, 1/1 hosted and 2/2 hybrid. Zero false accepts or rejects. Denied batch members and unavailable assignments made zero calls. In `r7` the allowed call returned a reversed batch, rejected with `id_mismatch`. |
| B3 → B4 receipt, 7 | Two supported proposals and five correct non-acceptances, zero false accepts or rejects. One each of explicit abstention, fabricated quote rejection, wrong request identity, truncation and withdrawal in flight. |
| B1 → B2 retrieval, 7 | At limit two, 4/4 eligible lists matched in order, including the empty set `n4`. Blocked `n5`–`n7` cover denied query, zero vector and wrong dimensions. Micro precision is hits/returned (5/5) and recall is hits/expected (5/5). Undefined ratios are `null`. No vector-truth misses. |
| B4 attempts, 5 | `a1` recovered on call two at 5 s. `a2` exhausted three calls at 35 s. `a3` timed out at 60 s and ignored late success. `a4` stayed pending for reconciliation. `a5` used the last allowed call. Across dispatch, inference and attempt cases, 19 unique reservations and 19 settlements at zero minor units. Replay made zero new calls and revoked reads never served cached results. |
| B5 lifecycle, 1 | Removing `cone` invalidated `cone, group, lookup, memo, note, study`. Retained `brick, kiln, parallel, rim, wheel`. Requeued plans for `group, lookup, memo, study`, cancelled `work-k`, blocked `cone, note`. No missed or extra IDs. Stale reads and late completion blocked. Duplicate event produced no work. |

**Observed limitation for A4** — replay `n3`. The vector order is `switch, tray`, while the two matching jobs are `tray, bisque`. One conflicting job displaced `bisque`. Job precision and recall were both 1/2 in this single case. Retain contextual review before any merge. Similarity alone gives no independent demand vote.

### Verification · 28 December 2026 IST · Windows, Node 24.24.0, npm 11.21.3 offline

| Command | Result |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/platform` before changes | 256/256 passed |
| `npm exec --offline -- vitest run tests/unit/platform/evaluation` | 12/12 passed |
| `npm exec --offline -- vitest run tests/unit/platform` after changes | 268/268 passed |
| `npm run test:unit` | 284/284 passed, including platform and B6 |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` | Passed on both TypeScript targets and worker/web builds |
| `git diff --check`, new-file whitespace, local links, JSON examples, limited secret-pattern and runtime import checks | Passed |

Fixed initial TypeScript inference failures in the route and inference result arrays without changing the pinned labels. The offline plan excludes Docker, database, browser, real providers, live sources and joint execution. No runtime imports, new dependencies or permission changes. Existing untracked live test excluded.

**Stop for joint review.** On explicit request, compare branches and both handoffs. First pass B3's compatibility proposal to A2/A3 and assert that an exact quote with the wrong semantic label fails. Replay `n3` with A4 and removal `e-k` through A4/A5. Verify `memo` and `study` retire, `brick` replaces `cone`, and `rim` remains independent. Compare A6 and B6 separately. A can record partial R3 evidence. R2.5, approved processing and model routes, pgvector, durable purge, queue recovery and roadmap acceptance remain open.

---

## B5 · dependency invalidation and reprocessing · 28 December 2026 IST

**Complete offline.** Local `feat/beacon-platform` and remote `feat/Siddhu` started at `9e246fef2f9470a9b3be1f5ad40f4dc25fbd9201`. B2 and B4 are present. [PR #2](https://github.com/Sidd7arth/Beacon/pull/2) is merged into `main`. Fetched the [B5 plan](https://github.com/Sidd7arth/Beacon/blob/78a46d406e186b25169c2772a2989a61ec5f40fd/docs/beacon/DEVELOPER_B_PLAN.md#b5) from `origin/feat/Sanjay` without switching branches or merging. Scope is [invalidation](../../src/storage/invalidation/index.ts), [fixtures](../../tests/unit/platform/invalidation.test.ts) and this handoff. R2.5 and durable deletion remain open.

### Private invalidation contract v1

`createInvalidation(snapshot, readCurrent)` takes a synthetic dependency graph and a separate trusted reader of current revision metadata and time. See the [first test](../../tests/unit/platform/invalidation.test.ts) for the stale B2 result. Each cache declares the query and **all** candidates as parents, including those below the cutoff. Cache and in-flight keys are opaque. The fixture accepts up to 128 revisions, 512 derived artifacts, 128 parents per artifact, 4,096 dimensions and 512 applied or deferred events. Duplicate IDs, ambiguous edges, cycles and missing parents reject the snapshot. Missing current rights deny reads of dependents and exclude candidates.

- `read(id)` checks all original inputs before reuse. `complete(workKey, neighborIds)` rechecks access and ranking before accepting a single completion. `neighbors(cacheId)` reruns B2 against permitted, version-matched embeddings before limiting results.
- `apply({eventId, revisionId, generation, kind})` handles withdrawal, expiry, revocation, correction and processor changes. A notice ahead of the reader blocks stale reads immediately. Retry the identical event once trusted state catches up. A conflicting event ID fails closed. A successful duplicate emits no additional work. Withdrawal, expiry and revocation stay blocked for that ID for the lifetime of this instance.
- Pending plans contain IDs, keys and reason codes. Keys bind the target and sorted eligible revisions including fingerprint, policy, generation, processor, schema and embedding space. Recheck with `checkIntent(id, key)` before work. `acceptEmbedding(key, batch)` accepts one compatible synthetic B1 row for the current generation. A processor or space change cannot reuse the old vector. A-owned artifacts stay retired pending separate review.

### Observed synthetic replay

| Step | Readable or affected IDs |
| --- | --- |
| Before withdrawal | Query `rev-demo-01` ranks `rev-demo-02` first, ahead of `rev-demo-03`. Independent `ind-1` returns `ind-2`. |
| Withdraw 02 at generation 2 | Stale `cache-a` read returns `withdrawn` before delivery. Retired once each — `rev-demo-02`, `statement-2`, `cluster`, `draft`, `research`, `cache-a`. Cancelled `work-a`. Late completion returns `inactive_work`. |
| Recompute and replay | Fresh top one for 01 is 03. Only 01 supports the shared cluster, draft and research plans. Replay produces empty invalidation, cancellation and intent sets. Reversing input and edge order preserves results. |
| Withdraw 01 next | Newly retired `rev-demo-01` and `statement-1`. Query blocked, no new intent and no permitted source for the shared draft. `cache-b`, `draft-b` and `work-b` remain usable. |

### Verification · 28 December 2026 IST · Windows, Node 24.24.0, npm 11.21.3 offline

| Command | Result |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/platform` before changes | 211/211 passed |
| `npm exec --offline -- vitest run tests/unit/platform/invalidation.test.ts` | 45/45 passed |
| `npm exec --offline -- vitest run tests/unit/platform` after changes | 256/256 passed |
| `npm run test:unit` | 272/272 passed, including the platform tests |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` | Passed for both TypeScript targets and worker/web builds |
| `git diff --check`, new-file whitespace, local links, JSON examples, limited secret-pattern and runtime import checks | Passed |

The first test failed before implementation. Fixed TypeScript graph narrowing and two regressions where an event arrived ahead of the reader or conflicting fingerprints shared a generation. The final run includes both cases. Database, browser, Docker, live source, model and joint evaluation suites were outside B5. No provider calls, runtime hooks or shared changes. Existing untracked live test excluded.

**For A** — replay withdrawal through A4/A5, verify retired drafts and research intents, and recheck independent evidence before any membership or eligibility decision. Record partial offline R3.3–R3.5 evidence only. Keep R2.5, processing rights and pgvector open. This in-memory simulation does not delete durable rows, B4 runtime caches, queued jobs, reports or backups. Integration still needs transactional invalidation, persisted generation and event guards, worker cancellation, and purge and restore verification.

**Next task, only when requested** — B6. First pin expected decisions and a versioned digest for a separate synthetic evaluation set in `tests/unit/platform/evaluation/`. Keep development examples out of measured cases.

---

## B4 · bounded provider execution · 28 December 2026 IST

**Complete offline.** Local branch `feat/beacon-platform` at `4a9d4730c5a38c77833df6169a2a532dcd120783`. Review branch `feat/Siddhu` starts at the same commit, already merged through [PR #1](https://github.com/Sidd7arth/Beacon/pull/1). Read the [B4 plan](https://github.com/Sidd7arth/Beacon/blob/78a46d406e186b25169c2772a2989a61ec5f40fd/docs/beacon/DEVELOPER_B_PLAN.md#b4) at `origin/feat/Sanjay` without merging or switching branches. B1 and B3 are present and all 144 platform tests passed before changes. Scope is [execution](../../src/providers/execution/index.ts), [fixtures](../../tests/unit/platform/execution.test.ts) and this handoff. R2.5 and live model approval remain open.

### Private execution contract v1

Call `execute(task, ports)` with a synthetic task, an injected clock, abortable delay, jitter offset, fake transport, current rights reader, attempt journal, separate response cache and optional cancellation signal. The [first test](../../tests/unit/platform/execution.test.ts) supplies the full fixture. The trusted reader supplies current mode, assignments, ordered B1 inputs, synthetic revisions and policy/configuration revisions independently of the response. Pass the same maps on replay. Each stage ID represents a unique stage run. The caller supplies its original start time, prior attempt count and remaining allowance.

For example, `stage-1` and `req-1` pin `extraction-v1`, hosted `demo/extractor` version `v1`, `rev-demo-01` with its fixture fingerprint and text, and revisions `p1` and `c1`. The response cites `We` at UTF-16 range [0, 2). B3 returns a synthetic request proposal. B1 checks routes and validates ordered `embedding-v1` batches. The work key covers the stage and parsed request, excluding trace and changing limits. Attempt IDs append the stage ordinal. Replays revalidate the current snapshot and cached body. The journal contains identifiers, zero reservations, durations, outcomes and usage, with unknown usage kept as `null`. Transport status and repair eligibility come from the injected adapter, never from generated text.

| Fixture | Fake calls | Observed outcome |
| --- | ---: | --- |
| Denied hosted transfer | 0 | `transfer_denied`, empty journal |
| Missing credentials or unknown/positive cost | 0 | `credentials_missing` or `budget_blocked` |
| Two prior attempts, one remaining | 1 | Final result accepted, one settlement. Eligible replay uses zero calls. Withdrawal blocks replay |
| Hybrid stage | 2 | Local embedding followed by hosted inference, separate keys |
| Two safe transient failures, quota reset and jitter | 3 | Attempts start at 0, 7,000 and 37,500 simulated ms. Three distinct IDs, three settlements |
| Exhausted retries | 3 | `budget_blocked` after 35 simulated seconds. Prior attempts reduce this count |
| Retry hint at stage cutoff | 1 | Pending timeout with no additional wait |
| Hung call, cancellation or ambiguous completion | 1 | Pending, no blind replay. Late success cannot write cache or settle again |
| Repeated repairable malformed proposal | 2 | One repair, then `invalid_proposal` |
| In-flight withdrawal or changed loaded version | 1 | `withdrawn` or `model_changed`, no cached result |

Applied the earliest caller, 180 s stage and 60 s call deadline. Enforced at most three attempts per stage, 4,096 generated tokens and 2 MiB decoded UTF-8 per call, with tighter caller limits. Retry delays use 5 s and 30 s bases with injected jitter up to 20% and later retry/quota hints. Unknown usage stays unknown. These are simulated controls. A real adapter must enforce token and byte limits during generation and reading.

### Verification · Windows, Node 24.24.0, npm 11.21.3 offline

| Command | Result on 28 December 2026 IST |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/platform/execution.test.ts` | 67/67 passed |
| `npm exec --offline -- vitest run tests/unit/platform` | 211/211 passed, including B4 |
| `npm run test:unit` | 227/227 passed, including platform tests |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` | Both TypeScript targets, lint, formatting and worker/web builds passed |
| `git diff --check`, new-file whitespace, links, example parsing, limited secret-pattern and runtime import checks | Passed |

The initial denied-transfer test failed before the module existed. Fixed TypeScript narrowing and two regression tests covering replay of a depleted budget and mutation of returned usage. No live provider, source, database, Docker, browser or joint evaluation tests ran under this offline assignment. No runtime imports, new dependencies or shared changes. Existing untracked live test excluded.

**For A** — record partial R3.4 fixture evidence only. Retain A09 and zero spend. At joint review, replay the B3 proposal through A2/A3 including an incorrect semantic label, and compare B2 with A4 on duplicates, conflicting jobs and independent accounts. Verify revocation during dispatch and before replay. R2.5, processing permissions, approved model routes, pgvector, durable deletion, persistent reservations and crash recovery remain separate.

**Next task, only when requested** — B5. First write `tests/unit/platform/invalidation.test.ts` with a deliberately stale cached neighbor list returning withdrawn `rev-demo-02`. Reject that reuse before recomputation. No B5 changes here.

---

## B3 · structured inference validation · 28 December 2026 IST

**Complete offline and ready for review in [PR #1](https://github.com/Sidd7arth/Beacon/pull/1).** Branch `feat/beacon-platform`, base `4530adc2b8f4ead4e13dd418dd74603508afaced`. Fetched the [B3 plan](https://github.com/Sidd7arth/Beacon/blob/ad1e32e51776c1bd6898d276d22ae8315c782a35/docs/beacon/DEVELOPER_B_PLAN.md#b3) from `origin/feat/Sanjay` at `ad1e32e51776c1bd6898d276d22ae8315c782a35` without merging or switching branches. Changes are the [validator](../../src/providers/inference/index.ts), [fixture tests](../../tests/unit/platform/inference.test.ts) and this handoff. B1 and B2 already met the offline plan. Their implementations and tests are unchanged. The pre-existing untracked live test remains separate.

**Next task, only when requested** — B4 bounded execution. Start `tests/unit/platform/execution.test.ts` with a denied hosted transfer and assert zero fake calls. Test that an admitted final attempt can return a valid response even when no future calls remain. B3 passes the supplied receipt context to B1 unchanged. No execution, retries or dispatch were added.

### Proposed private contract · extraction-v1

Call `validateInference(snapshot, current, response)`. Supply the immutable request separately from the untrusted envelope. The request has `requestId`, `schemaVersion`, `assignment` (agent, inference operation, location, provider, model, version) and one `evidence` record. Supply fresh `current.context` for B1 and `current.evidence` for A2. Evidence carries synthetic kind, normalizer version, revision ID, fingerprint and exact normalized text. Optional `boundaries.starts` and `boundaries.ends` restrict UTF-16 positions independently. Both snapshots must permit each cited span.

Each replay rechecks the current route, rights, ordered single ID, fingerprint, text and citations. No result is cached. B1 denials propagate. Identity, schema and citation failures return a safe code without partial assertions. A complete result returns `state: "synthetic"`, the inner proposal, metadata and derived missing fields. Unknown usage or confidence stays null. Confidence is uncalibrated. With a null proposal, `abstained` gives explicit abstention and `refused` or `truncated` gives a pending reason.

**Successful synthetic envelope** for the test's hosted demo assignment and A2 `synthetic-text-v1` text `We cannot export invoices because the API times out.` The counts and confidence below are fixture inputs.

```json
{
  "requestId": "req-demo-01",
  "schemaVersion": "extraction-v1",
  "provider": "demo",
  "model": "extractor",
  "version": "v1",
  "finishStatus": "complete",
  "usage": { "inputTokens": 14, "outputTokens": 52 },
  "confidence": 0.8,
  "proposal": {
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
}
```

**Redacted failure.** Moving the job start from 10 to 11 while retaining the same quote returns `{"state":"blocked","reason":"quote_mismatch"}`. Withdrawal on replay returns `withdrawn` even after a successful check.

### Verification · Windows, Node 24.24.0, npm 11.21.3 offline

| Command | Result on 28 December 2026 IST |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/platform` before B3 | 73/73 passed |
| `npm exec --offline -- vitest run tests/unit/platform/retrieval.test.ts` | 19/19 B2 tests passed, included in the baseline |
| `npm exec --offline -- vitest run tests/unit/platform/inference.test.ts` | 71/71 passed |
| `npm exec --offline -- vitest run tests/unit/platform` after B3 | 144/144 passed |
| `npm run test:unit` | 160/160 passed, including the platform suites |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` | Passed on both TypeScript targets and worker/web builds |
| `git diff --check`, new-file whitespace, local links, limited secret scan and runtime import review | Passed |

The initial test failed before the module existed and then exposed acceptance of the offset error. Exact slice comparison fixed it. An additional test exposed silent removal of an undeclared `__proto__` key. A strict seven-field schema now rejects it. The counts above are the final rerun. No Docker, database, browser, live source, real model or joint evaluation tests ran. B3 is pure offline validation.

**For A** — pass only `result.proposal` from the successful case to A3's `verifyProblemProposal` with the current A2 snapshot. Recheck raw spans and reject a semantically wrong but literal quote, for example a job labeled as actor. Test B2 suggestions against A4's duplicate, conflicting job and independent account cases. Record only partial R3.1 and R3.4 evidence. No shared changes proposed. R2.5, source text rights, model approval, pgvector, durable deletion and queue recovery remain open in the platform branch's records.

---

**B2 offline retrieval complete · ready for review · 28 December 2026 IST**

[Status](STATUS.md) · [Provider interfaces](AGENT_WORKFLOWS.md#provider-interfaces) · [R3.4](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md#8-observable-acceptance) · [Shared assignment plan](https://github.com/Sidd7arth/Beacon/blob/b267671255bc9c0960f39fc7a36ec61199b8249b/docs/beacon/PARALLEL_WORK.md)

## B2 · exact retrieval and withdrawal checks

**Next step** — review B2 in [PR #1](https://github.com/Sidd7arth/Beacon/pull/1). At joint integration, compare the returned IDs with A4's contextual review using a duplicate incident, a conflicting job and a withdrawn revision. A matching vector alone cannot merge a cluster, add a buyer or establish demand. Stop here until integration is requested.

Started from `42c4de5` on `feat/beacon-platform`. The shared plan names only the first assignment. B2 scope was inferred from [A4's open retrieval and removal work](https://github.com/Sidd7arth/Beacon/blob/5a2eb885d1a8e2c5ad7c75d2fa89388191852495/docs/beacon/HANDOFF_SANJAY.md), [decision A03](DECISIONS.md) and [identity and clustering](AGENT_WORKFLOWS.md#identity-and-clustering). The [retrieval function](../../src/storage/retrieval/index.ts) reuses the [B1 batch schema](../../src/providers/validation/index.ts). The [tests](../../tests/unit/platform/retrieval.test.ts) use synthetic fixtures only. No cross-branch imports, worker hooks, provider calls, migrations or database changes.

### Proposed B2 contract for A

- Call `retrieveNeighbors({ queryId, nowMs, batch, permissions, limit })` with a B1 synthetic result and a separate trusted permission snapshot. The fixture supports up to 128 revisions, one vector per ID, and one to ten results, default ten. Supply `id`, `allowRetrieval`, `withdrawn` and `expiresAtMs` for each reviewed revision. Missing rights deny access.
- Compare only eligible candidates with the query's provider, model, version, preprocessing and dimensions. Exclude the query itself. Scan all eligible vectors, rank by descending cosine similarity, break ties by ascending revision ID and truncate after filtering. The result contains `state: "synthetic"`, `queryId`, `space` and `neighbors`. An empty neighbor list is valid.
- For `rev-demo-01` with vector `[0.6, 0.8]`, the fixture ranks `rev-demo-02` at approximately 0.8 and `rev-demo-03` at approximately 0.6. With a limit of one, withdrawing the first match promotes the second on replay. Withdrawing the query returns `{"state":"blocked","reason":"withdrawn"}`. Other blocks include `invalid_input`, `duplicate_id`, `missing_query`, `permission_required`, `expired`, `dimension_mismatch` and `zero_vector`.
- The caller must supply current rights on every read. This pure function cannot detect a stale snapshot, delete persisted vectors or invalidate cached results. It returns suggestions for review without a similarity threshold or automatic assignment.

### B2 verification · 28 December 2026, 12:29–12:30 IST

Windows, Node 24.24.0 and npm 11.21.3 in offline mode. Counts overlap.

| Command | Result |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/platform/retrieval.test.ts` | 19/19 passed, including B1 output, withdrawal replay, expiry, access denial, mixed spaces, ties, malformed vectors and numeric extremes |
| `npm exec --offline -- vitest run tests/unit/platform` | 73/73 passed |
| `npm run test:unit` | 89/89 passed |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` | Passed, including worker and web production builds |
| `git diff --check`, new-file review, handoff links and limited secret checks | Passed |

**For A** — record B2 as partial offline evidence for R3.3–R3.5 in status, index, roadmap and validation. Retain A03 and keep the blockers for pgvector, processing rights and measured model routes open. The database, browser, live source and model evaluation suites were outside this isolated exercise. No roadmap gate changed.

**B1 integration follow-up** — review the proposed contract below against A1. When both assignments are available and joint testing is requested, replay `rev-demo-01`, a copy of the same incident and a withdrawn revision. Count buyers from reviewed provenance alone. A vector match adds no independent demand.

The review branch `feat/beacon-platform` starts from `main` at `a37fad5`. The earlier planning commit `b267671` is excluded from the branch. This record covers Developer B's changes only. No roadmap acceptance, shared policy change or model activation follows from these checks.

## B1 · offline validation

[Pure validators](../../src/providers/validation/index.ts) and [platform tests](../../tests/unit/platform/validation.test.ts) cover explicit local, hosted and hybrid routes with independent inference and embedding assignments. The successful synthetic hosted case makes one fake call. A denied transfer makes zero calls. The clock, remaining calls, permissions and model state come from test inputs. There are no runtime imports from the app or worker.

### Proposed contract v1 for A

The [test fixture](../../tests/unit/platform/validation.test.ts) supplies a trusted synthetic policy snapshot separately from the provider response. Both validators are pure. Neither validator authorizes a real call.

- `checkRoute` takes `mode` (local_only, hosted_only or hybrid), `agent`, `operation` (inference or embedding), `nowMs`, `deadlineMs`, `remainingCalls`, ordered `inputs` and `assignments`. Each input has a unique revision `id`, `withdrawn`, `expiresAtMs`, separate `inference` and `embedding` permissions, and `hostedProviders`. A hosted transfer requires the selected provider on every input's list.
- Exactly one assignment must match the agent and operation. Supply `location`, `provider`, `model`, pinned `version`, `loadedVersion`, `available`, `credentialsReady`, `expiresAtMs` and `maximumMinor`. Only a known zero cost with a remaining call passes. Embeddings also require `preprocessing` and `dimensions`. Success returns `ready` with the selected route and ordered IDs. There is no fallback.
- `validateEmbeddings` rechecks that context at receipt. Each response item must match its ordered input ID and assigned space. Usage is either an input unit count or explicit `null` for unknown. Withdrawal blocks the entire batch, including after dispatch. Downstream removal of stored vectors remains future work.

Synthetic result for the grouping agent with hybrid mode and the hosted demo embedding assignment

```json
{
  "state": "synthetic",
  "items": [{
    "id": "rev-demo-01",
    "space": {"provider":"demo","model":"encoder","version":"v1","preprocessing":"text-v1","dimensions":2},
    "vector": [0.6, 0.8]
  }],
  "usage": null
}
```

Failures return only `{"state":"blocked","reason":"transfer_denied"}` or the corresponding reason below. Keep dependent work pending.

| Failure group | Reasons |
| --- | --- |
| Input and routing | `invalid_input`, `not_configured`, `ambiguous_assignment`, `mode_mismatch`, `embedding_required` |
| Rights and limits | `withdrawn`, `permission_required`, `transfer_denied`, `expired`, `timeout`, `budget_blocked` |
| Readiness | `unavailable`, `credentials_missing`, `model_changed` |
| Response | `invalid_output`, `id_mismatch`, `space_mismatch`, `dimension_mismatch`, `zero_vector` |

## GitHub fixture repair

The checkout initially had five failing GitHub unit tests and six TypeScript errors. The adapter and tests were present without matching connector definitions. The repair includes the [GitHub adapter](../../src/sources/github.ts), its [five fixture tests](../../tests/unit/github.test.ts), the [contract](../../src/sources/contract.ts), [shared transport](../../src/sources/transport.ts), [Stack Exchange reader](../../src/sources/stack-exchange.ts) and [ingestion limits](../../src/sources/ingest.ts). The connector restricts its scope to `microsoft/vscode`. The shared transport checks origins, rejects redirects and bounds decoded JSON at 1 MiB. Existing connectors keep the 3,900-second initial window and 30-item recheck defaults.

Eight formatting failures came from CRLF line endings. Normalizing to the tracked LF bytes resolved them without changing shared configuration or test expectations. Windows checkouts with automatic CRLF conversion may reproduce the warnings.

The worker registry still excludes GitHub. Keep source permissions closed until the scope, registration, live diagnostic and earlier verification evidence are reconciled separately. The local live experiment is outside this PR. No live collection or model evaluation ran for this assignment.

## B1 verification before B2

Windows, Node 24.24.0, npm 11.21.3, disposable PostgreSQL 17 and local Chrome. The 87 passing tests include the focused GitHub and B1 runs within the 70 unit tests.

| Command | Result |
| --- | --- |
| `npm exec --offline -- vitest run tests/unit/github.test.ts` | 5/5 passed |
| `npm exec --offline -- vitest run tests/unit/platform` | 54/54 passed |
| `npm run test:unit` | 70/70 passed |
| `npm run typecheck`, `npm run lint`, `npm run format:check` | Both TypeScript targets passed. Lint and formatting passed across the project. |
| `npm run test:integration` | 16/16 passed on temporary databases |
| `npm run build` | Worker and Next.js production builds passed |
| `npm run test:e2e` | 1/1 HTTPS browser test passed |
| `git diff --check`, new-file whitespace, handoff links and limited credential-pattern checks | Passed |

## Notes for the integrator

Record B1 as isolated preparation in status and the roadmap index. Link the offline tests as partial R3.4 evidence in the roadmap and validation matrix. Keep explicit assignments and zero spending in decisions. Processing rights, actual model capability, measured quality, real timeouts, retry orchestration and pgvector remain open. Review R2.5 evidence independently before updating that gate.
