# Data model and lifecycle

Logical PostgreSQL design. [Migrations](../../db/migrations) implement the foundation and source stages. Later-stage records remain planned. [Architecture](SYSTEM_ARCHITECTURE.md) · [Evidence policy](SOURCE_POLICY_MATRIX.md) · [Jobs](SCHEDULING_AND_PUBLICATION.md)

R2 uses a single active scope per platform. Each run references a policy revision and records its transport on request reservation. A checkpoint and its evidence revisions and events share a transaction. The permission-aware view exposes the live marker separately. The diagnostic excludes unverified and fixture observations. See [R2 limits](ROADMAP-02-EVIDENCE.md).

## Conventions

Use UUID primary keys, UTC instants (timestamptz), dates for local publication days, bounded enums with checks, foreign keys, explicit nullability, created time and revision. Monetary values are decimal amounts with ISO currency, units and period. Null means unknown with reason. Use typed columns for keys, filters and constraints. Schema-versioned JSON is reserved for bounded variable payloads. All owner content is scoped to the configured owner. Runtime secrets live outside the database.

```text
platform → source item → item revision → evidence → signal → problem
                                          │                  ↕ membership
research reference → claim ↔ claim evidence┘                cluster revision
                         │                                   ↓
listing → dated observation     assessment ← candidate revision
                                    ↓
                              challenge → evaluation → decision
                                                          ↓
                                     report → selection snapshot → evidence refs
                                        └──→ delivery attempts
```

## Records and invariants by introducing roadmap

| Stage and records | Minimum fields and relationships | Database invariants and access paths |
| --- | --- | --- |
| 1 owner, session, config_revision | Single owner key, credential epoch, session digest, expiry, revoked time, nonsecret settings version | One owner row, unique digest, index expiry. Rotate sessions on credential change. Unique configuration kind and revision |
| 1 migration, audit_event | Version, checksum, applied time. Actor, action, target, trace, outcome, timestamp | Unique migration version. Append audit rows with index on target and time. No personal payload |
| 1 job_run, job_attempt, outbox | Domain key, state, due, lease owner/epoch/expiry, input revision, deadline, trace, safe error. Outbox topic and event key | Unique job type and domain key, unique run and attempt, unique event key. Partial index on due pending jobs and expired leases |
| 1 policy_revision, budget_bucket, reservation, usage_event | Purpose, scope, reviewed rights, expiry. Budget scope, interval, currency, limit, spent, held. Attempt, model, units, cost and latency | Unique scope and period, nonnegative ledger, atomic reserve. Unique charge key and indexed open reservations |
| 2 platform, connector, source_run, checkpoint | Platform family, connector scope, policy, cadence, cursor, last success, next due, quota reset, run counts | Unique platform and scope, unique source and due slot, compare-and-swap checkpoint revision. Index due time and latest run |
| 2 source_item, item_revision, evidence | Stable native identity, canonical link, observed/published/edited dates, permitted content reference, revision fingerprint, lineage, expiry and removal | Unique platform, native namespace and native ID across queries. Unique item and upstream revision or permitted fingerprint. Index observation time, expiry, source and tombstones |
| 3 signal, problem, embedding | Evidence ID, spans, account and incident group when permitted, class, pain, persona, workaround, uncertainty, processor version. Vector space and normalized vector | Unique input revision, processor version and output ordinal. Index incident, problem and embedding space. Check dimension and finite nonzero vectors |
| 3 cluster, cluster_revision, membership, cluster_event | Representative problem, member statement IDs, confidence, effective interval, merge/split parents and rationale | Unique cluster and revision. One primary live membership per statement, secondary links explicit. Index both edges, forbid ancestry cycles and empty active groups |
| 3 candidate, candidate_revision | Canonical ID, alias, cluster revision or strategic reference, segment, use case, proposed wedge, status | Unique candidate and revision, index status and segment. A strategic seed must gain a demand cluster before selection |
| 4 reference, claim, claim_evidence | Publisher, URL, publication and retrieval times, permission and freshness. Claim text, type, verification status, source spans, confidence, calculation dependency IDs | Unique reference revision and unique claim-evidence pair. Index expiry, candidate and claim kind. A verified fact needs an active cited edge, enforced at commit |
| 4 organization, product, listing, price, market_cap, disclosure | Entity aliases and domains. Listing ticker, exchange, effective period. Pricing unit, tier, tax basis and period. Cap links listing, provider, as-of, delay and currency. Disclosure has kind and dated source | Unique exchange, ticker and validity start. Unique listing, provider and observation instant. Positive amounts when known, no cap without listing. Distinct valuation and funding kinds |
| 4 market_scenario, assumption | Segment, geography, horizon, customer counts, price basis, currency, formulas, sources and sensitivities | Unique revision and scenario name, nonnegative values. Check SOM ≤ SAM ≤ TAM on comparable scope. Preserve prior inputs |
| 5 assessment, channel, experiment, challenge | Buyer evidence, economics inputs, channel milestones, constraints, validation type, test environment, observed output, reviewer, counterclaims and blockers | Foreign keys to candidate and evidence revisions. Unique ordered run per input set, index unresolved blockers. Positive test states require artifacts |
| 6 ruleset, evaluation, component, gate, ranking, selection_history | Weights, thresholds, version, input snapshot, scores, explanations, evidence links, mode, profile revision, rejection and material change | Unique immutable ruleset version, unique evaluation input key. One component per dimension and gate per code. Scores 0–100, total weights checked on activation. Index canonical candidate and decision time |
| 7 report, report_item, snapshot_reference | Local date, zone, version, status, coverage, cutoff, published time, payload, evaluation IDs, ruleset, mode, content digest and correction reason | Unique date and version for the single configured zone, one current published version per date. Rank 1–5, unique report and rank, unique report and canonical candidate. Zero items allowed |
| 7 delivery, delivery_attempt | Report, approved destination reference, channel, dedupe key, provider receipt, state, attempts | Unique report, destination and channel, unique attempt ordinal, pending index. Outbox intent committed with report |
| 8 owner_annotation, profile_revision | Saved flag, bounded note, owner status, skills, available hours, capital with currency and effective time | Unique owner and candidate for current annotation. Optimistic revision, private profile access. Owner actions cannot overwrite gates |
| 9 recovery_test, retention_run | Backup reference, observed RPO/RTO, restore checks, removal ledger position, outcome | Append rehearsal evidence. No production payloads in test results |

## Transaction boundaries

- **Ingest.** Lock a source scope and check the lease epoch. Upsert items and revisions, link existing evidence without inflating incident counts, then advance one page checkpoint and emit work together. A crash before commit replays, a crash after commit reuses keys. Keep a completed high-water mark separate from a page resume token.
- **Derive.** Use immutable input IDs plus policy, model, schema and processor revisions as the work key. Lock affected cluster IDs in stable order during merges. Close memberships and create successor revisions in one transaction. Invalidate dependent assessments, preserve history, queue recomputation once.
- **Decide.** Bind all component and gate records to an immutable evidence set. Validate required edges, weights and reviewer independence before committing. Serialize access to prior publication history during final selection. Owner actions do not turn a rejected evaluation into a pass.
- **Publish.** Lock the date, validate current rights and exclusions, insert eligible items and delivery intents, and mark published in one transaction. Return the existing report on a duplicate trigger. No provider call inside an open database transaction.

## Retention versus history

Keep permitted decision metadata and immutable report versions. Store revocable content separately behind evidence IDs. Snapshot only allowed claims, references, facts, calculations and rules. Treat derived personal data as protected. If the license cannot support historical display, retain only authorized minimal facts or exclude that source from the report.

On deletion, expiry or revocation immediately block reads and processing. Resolve all dependent excerpts, logs, vectors, assignments, caches, claims, report projections, backups and queued messages. Purge or redact within the strictest applicable deadline. Mark affected references withdrawn where allowed. Remove linkable identifiers where required. Recompute live candidates and eligibility. Do not substitute today's evidence in a past report. Record a minimal nonidentifying audit outcome where lawful. Restore must reapply the deletion ledger before access. A source stays off if this cannot be demonstrated.

## Migration practice

Propose ordered SQL files with unique versions and checksums, application advisory lock and a separate migrator role. Apply each transactional change once. Document nontransactional index operations and resumable progress separately. Create pg-boss schema through its supported migration path. Verify extension availability before vector work. Use expand, backfill, validate, switch reads, retire only with explicit approval for destructive changes. Never auto-reset. Test clean install, replay, checksum drift, upgrade from prior release and restore to an isolated database. Fail readiness on incompatible schema.
