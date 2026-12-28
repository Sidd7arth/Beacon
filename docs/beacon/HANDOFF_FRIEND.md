# Developer B · platform handoff

**B1 complete offline · 28 December 2026 IST**

[Status](STATUS.md) · [Provider interfaces](AGENT_WORKFLOWS.md#provider-interfaces) · [R3.4](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md#8-observable-acceptance) · [Shared assignment plan](https://github.com/Sidd7arth/Beacon/blob/b267671255bc9c0960f39fc7a36ec61199b8249b/docs/beacon/PARALLEL_WORK.md)

**Next step for integration** — review the proposed contract below against A1. When both assignments are available and joint testing is requested, replay `rev-demo-01`, a copy of the same incident and a withdrawn revision. Count buyers from reviewed provenance alone. A vector match adds no independent demand.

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

## Verification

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
