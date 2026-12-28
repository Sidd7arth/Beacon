# Sanjay · product and integration

[Shared plan and file ownership](PARALLEL_WORK.md) · [Friend's progress](HANDOFF_FRIEND.md) · [Status](STATUS.md) · [Blockers](BLOCKERS.md)

You own problem analysis, market and commercial reasoning, selection, report content, dashboard and overall integration. Your friend owns adapters, worker, storage and operations. **A1 through A6 are complete offline.** Resume from [progress](#progress--a-writes-here) before requesting more work.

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

### A3 and A4 · offline revision 2

2026-12-28 IST · `feat/Sanjay` · A6 published at `ad1e32e`. Revision 2 completed on that base. [Individual assignments through R9](PARALLEL_WORK.md#individual-assignments-through-r9) pair A7–A42 with B7–B42 across the 36 remaining acceptance checks. B’s handoff on `feat/beacon-platform` at `4a9d473` reports B1–B3 complete offline. B4 is next in the [offline platform plan](DEVELOPER_B_PLAN.md#b4). No change to B’s files.

**Resume point.** Start with A-side compatibility fixtures using B3’s published synthetic example. Pass only `result.proposal` to A3’s `verifyProblemProposal` with the current A2 snapshot. Check the original spans, a job mislabeled as actor, stale fingerprints and withdrawal. Then compare B2’s neighbor IDs with A4’s handling of conflicting jobs and A1’s repeated incidents. Joint execution against B’s code remains unverified. A7 can prepare the R2.5 reconciliation checklist while B continues offline. Live collection requires scoped approval. Do not advance R3 on fixture results.

**Changes and compatibility**

- [A3 rules](../../src/intelligence/extraction/rules.ts) and [extraction](../../src/intelligence/extraction/index.ts) now use `offline-english-v2`. A direct inability with a stated cause can cite a limited set of internal actors such as “our crew” and “our technicians”. This is a fixture interpretation. It establishes no real buyer identity. The parser separates explicitly linked consequences from causes, retaining normalized and original ranges. Ambiguous consequences and mixed speakers stay under review.
- [A4 comparison](../../src/clusters/statements.ts) and [revision replay](../../src/clusters/index.ts) now use `offline-clusters-v2`. The matching rules cover consignment/shipment wording for tracking, tracing and locating, and offline/disconnected states for the same supported device. They preserve the action, number, segment, subject and evidence. Reviewed aliases take precedence. Different named roles require review. No automatic merge or payment inference.
- **Replay impact.** V1 parent IDs and dependent draft revisions change. Rebuild from current permitted inputs and reconcile old actions against the new suggestions. A stale parent must fail. Retire old draft revisions before reusing work. A2 fingerprints, A3 proposal fields and B’s provider contracts are unchanged.

**Offline evaluation.** Run `node tests/unit/product/evaluation/report.ts` on Node 24. The [report](../../tests/unit/product/evaluation/report.ts) exposes the original `freight-v1` regression and the separate `operations-v1` results. [New labels](../../tests/unit/product/evaluation/operations.ts) cover ten English reports and eleven pairs, 32 texts in total. They were fixed and run on v1 before the rule changes. Both label digests are pinned. These targeted synthetic examples were visible during development. Use fresh blinded examples for independent estimates.

| Positive outcomes | Freight v1 → v2 rules | Operations v1 → v2 rules |
| --- | --- | --- |
| Firsthand English classification | 5/6 → 6/6 | 1/5 → 4/5 |
| Exact extraction including all expected fields | 4/6 → 6/6 | 0/5 → 4/5 |
| Correct link suggestions | 5/8 → 8/8 | 0/5 → 4/5 |
| Initial research after simulated review | 2/5 → 5/5 | 0/4 → 3/4 |

V2 produced zero false suggestions on the labeled pairs. One freight pair and two operations pairs stayed under review. The English route still abstains on both Spanish probes. In the new set, `studio` uses an unfamiliar actor (“our illustrators”) and `unseen` uses “show” versus “display” for timetables. The first stayed under review and the second missed both a link and a research intent. Keep these limitations visible. A small sample cannot establish production accuracy.

**Checks on Windows, Node 24.24.0 and npm 11.21.3 offline**

| Check | Result |
| --- | --- |
| `vitest run tests/unit/product/phrasing tests/unit/product/evaluation` | 65 passed across [targeted tests](../../tests/unit/product/phrasing.test.ts) and [evaluation](../../tests/unit/product/evaluation/evaluation.test.ts). Includes exact citations, role conflicts, replay, split and removal |
| Additional in-memory exercise | Five extraction cases and 300 action/device combinations passed. No automatic merges |
| `npm exec --offline -- vitest run tests/unit/product` and `npm run test:unit` | 209 product and 220 total unit tests passed. Counts overlap |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed for web and worker targets |
| `npm run format:check` | Failed on the same 46 unchanged CRLF files. Changed TypeScript passed default Prettier. Project paths passed with `--end-of-line auto` |
| Plan checks | Matched all 36 remaining requirement IDs to the product requirements, roadmaps and validation matrix. Verified both assignments per row and local links |
| Integration, database, browser, provider and live checks | Unrun. These changes exercise offline functions and documentation only |

**For integration.** Add partial R3.1–R3.3 and R3.5 synthetic evidence to validation. Retain the original A6 measurements below for comparison. Keep R2.5 blocked and R3 unaccepted in status, index and roadmaps. No new processor, policy change or approval. Permissions, pgvector, model evaluation and durable withdrawal remain open.

### A6 · offline pipeline evaluation

2026-12-28 IST · `feat/Sanjay` · A5 pushed and verified at `5a2eb88`. A6 completed locally on that base. See [frozen labels](../../tests/unit/product/evaluation/fixtures.ts), [JSON report generator](../../tests/unit/product/evaluation/report.ts) and [regression tests](../../tests/unit/product/evaluation/evaluation.test.ts). No runtime or shared configuration changes.

**Historical baseline.** The A3/A4 follow-up above addresses the recorded misses. The table below describes the v1 rules at `ad1e32e`. Running the current report measures v2.

**Reproduce.** On Node 24 run `node tests/unit/product/evaluation/report.ts` from the repo root for the measured JSON, then `npm exec --offline -- vitest run tests/unit/product/evaluation`. There is no `test:evaluation` npm script yet. The fixture file was frozen before evaluation (Git blob `cfd7c10`). Tests pin the label digest and check for repeated full texts against the existing top-level A1–A5 product tests. The author knew the grammar. These small synthetic cases give no estimate of deployed model quality or real customer demand.

**Offline results.** The 40 synthetic texts cover 15 individual reports, 12 English pairs and one separate YC reference. Routes were `synthetic-text-v1`, `offline-english-v1`, `offline-clusters-v1` and `offline-candidates-v1`. No provider or live source data was used. Every suggested link went through a simulated review without aliases or labels. Research measures whether a new initial research intent appeared.

| Task | Cases | TP | FP | TN | FN | Abstained | Precision | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| English firsthand problem or need | 13 | 5 | 0 | 3 | 0 | 5 | 5/5 | 5/6 |
| Spanish probes on the English route | 2 | 0 | 0 | 0 | 0 | 2 | Undefined | 0/1 |
| English link suggestions | 12 | 5 | 0 | 3 | 2 | 2 | 5/5 | 5/8 |
| English initial research from pairs | 12 | 2 | 0 | 7 | 3 | 0 | 2/2 | 2/5 |

The four confusion counts cover explicit decisions only. Recall includes all labeled positives, including abstentions. One pair had insufficient context for a binary link label and correctly went to review. The test suite pins the measured errors, so passing tests do not imply perfect extraction or matching.

- Four of six positive English reports matched every expected field and signal. `freeform` went to review. In `compound`, A3 included a consequence inside the barrier and missed the separate consequence. The exact citations still resolved. Hostile, negated, promotional, indirect and missing-actor reports produced no clusters or research.
- No false merge occurred. `synonym` and `paraphrase` were separated on job and barrier wording respectively. In `upstream`, an unsupported actor prevented comparison. Those three misses also explain the missed research intents. Repeated incidents, repeated contributors and uncertain identity added no second account.
- Both drafts survived replay without repeat work. Copies added no support. Splits and withdrawals invalidated the drafts. The YC reference added zero demand votes, prompted initial research only after a reviewed question and was retired on withdrawal.

**Verification on Windows at 12:14–12:15 IST with Node 24.24.0 and npm 11.21.3 offline**

| Check | Observed result |
| --- | --- |
| Report command and `vitest run tests/unit/product/evaluation` | Reproducible JSON and 29 passing tests |
| `npm exec --offline -- vitest run tests/unit/product` and `npm run test:unit` | 173 product tests and 184 total unit tests passed |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed for web and worker targets |
| `npm run format:check` | Failed on 46 unchanged CRLF files. Default Prettier passed on A6 files. Project paths passed with `--end-of-line auto` |
| Database, browser, model and live checks | Not run. The evaluation uses deterministic in-memory fixtures only |

**For integration.** Record partial synthetic evidence for R3.1–R3.3 and R3.5 in validation. Preserve the measured misses. Keep R2.5 blocked and R3 unaccepted in status, index and roadmaps. No policy decision changed. B's runtime route checks, authorized data and model evaluation, persistence and durable withdrawal remain unverified here.

**Platform update.** The [B2–B6 plan](DEVELOPER_B_PLAN.md) follows B’s published branch at `4530adc`. B reports B1 validation and B2 exact retrieval complete offline. B3 is structured inference validation. Read B’s handoff on `feat/beacon-platform` before joint testing. The copy on this branch predates B1. Review the separate GitHub adapter changes when comparing branches.

### A5 · candidate formation and initial research

2026-12-28 IST · `feat/Sanjay` · A4 pushed and verified at `691f747`. A5 completed locally on that base. See [candidate formation](../../src/intelligence/candidates/index.ts), [cluster fixtures](../../tests/unit/product/candidates.test.ts) and [strategic fixtures](../../tests/unit/product/candidates.strategic.test.ts).

**Follow-up.** A6 above records the measured baseline for A1–A5 and the limits of the offline evaluation.

**Offline contract for integration.** `formCandidates(batch, { strategicReviews, previousRevisions })` replays a complete A4 synthetic batch. Both options default to empty arrays. Route `offline-candidates-v1` uses fixed English templates. Treat all source text and interpolated strings as untrusted data.

- A reviewed cluster needs two independent A1 accounts to produce a draft. The invoice export pair `rev-demo-01` and `rev-demo-02` yields one draft. A second pair sharing an incident stays in `pendingClusters` with exclusion reasons. One platform can prompt initial research while the second platform remains missing. The purchase statement in the example is a quote only. Qualification still requires independent customer demand on two permitted platforms and credible evidence of spend or willingness to pay.
- Follow `candidateRevision` to `clusterRevision` and `supportingStatements[].evidence.fields` for exact normalized and original spans. The proposed recovery step and questions are hypotheses. Confidence is unmeasured. The local candidate ID uses segment and first sorted cluster member. Removing that member can change the ID. Use `clusterInvalidations` to follow A4 successors. Durable aliases remain open.
- YC references stay in `strategicLeads` with zero demand votes. To ask a specific question, supply a reviewed A2 span with `revisionId`, `fingerprint`, `start`, `end`, `quote` and a `focus` of `problem_frequency` or `existing_workaround`. A5 checks the span and relies on the fixture reviewer for relevance. No question leaves the lead pending. A stale citation fails closed.
- Pass `currentRevisions` back as `previousRevisions` for the same complete snapshot scope. A partial batch would retire omitted drafts. Discard `invalidatedRevisions` and their dependent work before processing new `initialResearch` entries keyed by candidate revision. Unchanged drafts produce no repeat work. A split, correction or withdrawal rebuilds only eligible successors for research. A stale A4 action log must be reconciled before reuse. These are in-memory results only. No queue, deletion from storage, scoring or publication occurs.

**Verification on Windows with Node 24.24.0 and npm 11.21.3 offline**

| Check | Observed result |
| --- | --- |
| `vitest run tests/unit/product/candidates` | 25 passed across 14 cluster and 11 strategic cases |
| Additional in-memory Node exercise | 128 reports produced 64 drafts. Nine withdrawal replays with reversed input and duplicate actions invalidated exactly the affected drafts |
| `npm exec --offline -- vitest run tests/unit/product` and `npm run test:unit` | 144 product tests and 155 total unit tests passed |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed, including both compilation targets and the production web build |
| `npm run format:check` | Failed on the same 46 unchanged CRLF files. Default Prettier passed on A5 files. Project paths passed with `--end-of-line auto` |
| Database, browser, model and live checks | Not run. A5 is isolated from runtime and provider code. No separate `test:evaluation` script is defined |

**For integration.** Keep R2.5 blocked and R3 unaccepted in status, index and roadmap. Record partial synthetic R3.5 traceability and withdrawal evidence in validation. No policy decision changed. Authorized source processing, a configured model, persistence, real queue cancellation and reprocessing, and measured quality remain open. Coordinate those contracts with B before integration.

### A4 · offline problem clustering

2026-12-28 IST · `feat/Sanjay` · A3 pushed and verified at `5520f8c`. A4 completed locally on that base. See [statement preparation and comparison](../../src/clusters/statements.ts), [cluster lifecycle](../../src/clusters/index.ts), [development tests](../../tests/unit/product/clusters.test.ts) and [separate evaluation pairs](../../tests/unit/product/clusters.evaluation.test.ts).

**Follow-up.** A5 above covers candidate formation, eligibility for initial research and invalidation using these reviewed clusters.

**Offline contract.** `clusterProblems({ kind: "synthetic", reports, actions })` replays one bounded batch. Each report contains A2's revision ID, format, text and withdrawal flag plus the reviewed segment ID, original platform, contributor and incident references and duplicate link. Use the exact names in [the fixture helper](../../tests/unit/product/clusters.test.ts). A3 re-extracts each eligible statement. Unknown segments, ambiguous copies, strategic references and unsupported extractions stay in `held` with reason codes.

- Start with no actions. Each eligible revision starts in one cluster. Compare whole job and barrier phrases, segment, signal and context. Optional `equivalentJobs` and `equivalentBarriers` are disjoint groups of reviewed phrases in each vocabulary. Without them, wording differences may miss a match. A repeated job with no independent constraint goes to review. No automatic merges.
- Example from the development fixtures. “We cannot export invoices because the API times out” and “I struggle to export invoices because the API times out” produce a suggestion. Changing export to import keeps them separate. After a reviewed merge, A1 still counts only one supporting account if the two people describe the same incident.
- Replay the original batch plus ordered actions. Each needs an operation ID, reviewer reference and reason. A merge cites two current parent revision IDs from a suggestion. A split names one parent and partitions all member IDs exactly once. A withdrawal names the parent and one member. Each edit records before and after membership, invalidates the parent revisions and creates successor links. Identical retries are safe. A conflicting retry, stale parent or incompatible merge fails the batch.
- `statements` carries current citations. `clusters` includes sorted members and A1 independence summaries. `history` and `invalidations` preserve revision lineage. The caller must supply the full log for replay. If a base snapshot is already withdrawn, old actions depending on it fail closed and need reconciliation. No durable purge, queue or downstream recomputation is implemented.

**Verification on Windows with Node 24.24.0 and npm 11.21.3 offline**

| Check | Observed result |
| --- | --- |
| `vitest run tests/unit/product/clusters` | 36 passed including 27 development cases and 9 separate English pairs. The 3 expected matches merged only on review, 3 conflicts stayed separate and 3 uncertain cases abstained. Zero label mismatches |
| Additional in-memory Node exercise | 90 replays passed across 15 merge/split pairs of six reports, rotating input and duplicating reports and actions |
| `npm exec --offline -- vitest run tests/unit/product` and `npm run test:unit` | 119 product tests and 130 total unit tests passed |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed, including both compilation targets and the production web build |
| `npm run format:check` | Failed on the same 46 unchanged CRLF files. Default Prettier passed on A4 files. Project paths passed with `--end-of-line auto` |
| Database, browser, model and live checks | Not run. A4 has no runtime, database, UI or provider integration |

**For integration.** Record partial synthetic evidence for R3.3. Version `offline-clusters-v1` compares pairs directly with caps of 128 reports and 256 actions. The small evaluation exercises known grammar patterns. It cannot establish model accuracy or calibrate automatic merging. B's vector retrieval and persistence work, permission-aware removal, real reviewer authorization and measured integration remain open. Keep R2.5 blocked and R3 unaccepted.

### A3 · frustration classification and problem extraction

2026-12-28 IST · `feat/Sanjay` · A2 pushed and verified at `d87da94`. A3 completed locally on that base. See the [extractor and proposal validator](../../src/intelligence/extraction/index.ts), [offline rules](../../src/intelligence/extraction/rules.ts) and [synthetic tests](../../tests/unit/product/extraction.test.ts).

**Handoff to A4.** Use A1 for independence and inspect A3 citations before grouping. A firsthand label alone cannot establish contributor or incident identity. Review B's actual branch and handoff before any integration.

**Offline contract.** `extractProblem(snapshot)` accepts the same current synthetic snapshot as A2. Version `offline-english-v1` distinguishes pain, request, workaround, comparison, neutral and unknown signals from firsthand, hearsay, speculation, promotion and unclear perspectives. Results carry the revision, fingerprint, normalizer version, whole-report basis, cited fields and an explicit list of missing fields. Each non-null field includes its original and normalized A2 ranges. Confidence is unmeasured.

| Synthetic input | Observed result |
| --- | --- |
| We cannot export invoices because the API times out. This delays payroll. We use a spreadsheet instead. | Firsthand pain. Actor “We”, job “export invoices”, barrier “the API times out”, consequence “This delays payroll” and workaround “We use a spreadsheet instead”. Context and buying statement stay null |
| Exporting invoices keeps failing. | Pain with an unknown actor. Review required |
| We spend 2 hours enjoying music. | Duration retained. Frustration unknown |
| We cannot export invoices. We pay $40/month for coffee. | Review required. No payment linked to the problem |

`verifyProblemProposal(snapshot, candidate)` checks a simulated response. Supply `revisionId`, `fingerprint`, `signal`, `perspective` and a nonempty `fields` object. Each proposed field supplies normalized `start`, `end` and `quote`. A2 verifies the exact occurrence. A3 also requires the label and field position to match the full report's rule result. Unexpected properties or enums fail with `invalid_proposal`. Unsupported interpretations fail with `unsupported_context`. A2 reference and withdrawal errors propagate. Omitting a recognized field leaves it null and marks the result for review.

**Limits and integration notes.** These English rules handle a single report of up to 2,048 normalized UTF-16 units and up to three short follow-up sentences. They can miss paraphrases and misunderstand complex context. They preserve purchase wording without establishing willingness to pay. Source text is inert and the module has no tool or provider interface. Treat all output as untrusted. The tests exercise R3.1 offline with examples used to develop the rules. No held-out model evaluation or customer validation occurred. Record this partial evidence during integration. Keep R2.5 blocked and R3 unaccepted. No new permissions, dependencies, scoring, storage or runtime changes.

| Windows · Node 24.24.0 · npm 11.21.3 offline | Result |
| --- | --- |
| `vitest run tests/unit/product/extraction.test.ts` | 44 passed |
| `npm exec --offline -- vitest run tests/unit/product` and `npm run test:unit` | 83 product tests and 94 total unit tests passed |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed, including worker and Next.js production builds |
| `npm run format:check` | Failed on 46 unchanged CRLF files. Default Prettier passed for all A3 code and tests. All project paths passed with `--end-of-line auto` |
| Database, browser, live source and model checks | Not run. A3 is isolated from those systems |

### A2 · text normalization and evidence traceability

2026-12-28 IST · `feat/Sanjay` · base `41ee8de`. Offline preparation in `src/intelligence/normalization/`, `tests/unit/product/` and this file. R2.5 remains blocked.

**Handoff to A3.** Use the A2 resolver for each quoted assertion, leave absent actors unknown and test that claims unsupported by context stay unverified.

| Offline checks on Windows, Node 24.24.0 and npm 11.21.3 | Result |
| --- | --- |
| `vitest run tests/unit/product/normalization.test.ts` | 18 passed, including repeated quotes, amount and date preservation, Unicode boundaries, markup, stale references, withdrawal and hostile input |
| `npm exec --offline -- vitest run tests/unit/product` and `npm run test:unit` | 39 product tests and 50 total unit tests passed |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed, including worker and Next.js production builds |
| `npm run format:check` | Failed on the same 46 unchanged CRLF files as A1. Both A2 files passed default Prettier and all project paths passed with `--end-of-line auto` |
| Database, browser, model and live checks | Not run. No storage, UI, provider or source integration in A2 |

**For integration.** The [normalizer](../../src/intelligence/normalization/index.ts) and [tests](../../tests/unit/product/normalization.test.ts) cover the text and reference checks in R3.1 using synthetic data. No provider, runtime integration, permission, migration or scoring changes. Leave R3.1 open until the extraction workflow also proves unsupported fields remain unknown and untrusted text cannot trigger tools. Keep R2.5 and R3 dependencies unchanged.

**Proposed A2 contract.** `normalizeEvidence` accepts one current synthetic snapshot. It returns normalized text, revision ID, version, fingerprint and a local `resolve` function. All ranges use JavaScript UTF-16 offsets with the end excluded. Preserve the fingerprint issued for the input when validating a later response. This ties the reference to the exact original text, format, revision and normalizer version. It does not establish permission. Discard old resolvers on edit or withdrawal and check the current snapshot before reusing a quote.

Short synthetic example

```ts
const evidence = normalizeEvidence({
  kind: "synthetic",
  revisionId: "rev-demo-01",
  format: "plain",
  withdrawn: false,
  text: "  We spend\t3 \r\n hours every Friday.",
});
const span = evidence.resolve({
  revisionId: evidence.revisionId,
  fingerprint: evidence.fingerprint,
  start: 9,
  end: 16,
  quote: "3 hours",
});
```

Observed `span.normalized` covers `[9, 16)`. The original covers `[11, 21)` and recovers `"3 \r\n hours"`. Exact citation checks cannot tell whether a quote omits a nearby negation. Later extraction must assess the full context.

- Version `synthetic-text-v1` uses NFC, collapses whitespace, preserves wording and rejects split graphemes. The offline bound is 65,536 UTF-16 units for both original and normalized text.
- Plain text stays literal. Fixture markup supports balanced lowercase `b`, `i`, `em`, `strong`, `code`, `p`, `div`, line breaks via `br` and a limited set of entities. Unsupported markup fails closed. Treat both text and raw quotes as untrusted, including tags between cited words. Render as text only.
- Invalid snapshots throw `invalid_revision`, `withdrawn` or `invalid_markup`. Failed lookups throw `invalid_reference`, `revision_mismatch`, `invalid_boundary` or `quote_mismatch`. Never search for an alternate occurrence to rescue a failed reference.

### A1 · previous handoff

| Field | Latest entry |
| --- | --- |
| Task, date, base and branch | A1 · 2026-12-28 IST · b267671 on feat/Sanjay |
| State and changed files | Completed [offline summarizer](../../src/intelligence/independence/index.ts), [synthetic tests](../../tests/unit/product/independence.test.ts) and this handoff. No runtime imports from the app or worker |
| Evidence for integration | A1 covers the synthetic independence cases in R3.2. No real demand, payment, model quality or source access demonstrated. R2.5 remains blocked and R3 remains unaccepted |
| A1 integration follow-up | When B1 is available and integration is requested, review B's handoff, compare the `rev-demo-01` input and failure states, rerun both suites and consolidate the central records. Keep live access and runtime wiring off |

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
