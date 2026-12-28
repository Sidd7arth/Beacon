# Developer B · platform handoff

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
