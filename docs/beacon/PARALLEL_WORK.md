# Beacon parallel work plan

Start here with [status](STATUS.md), [roadmaps](ROADMAP_INDEX.md) and your own handoff. The shared code baseline for this plan is `a37fad5`. Check your actual revision and local changes before starting. This plan assigns work. It does not claim either person has started it.

| Person | Owns | First assignment | Progress and copyable agent prompt |
| --- | --- | --- | --- |
| A · Sanjay | Problem analysis, business decisions, owner experience and integration | A1 · distinguish independent incidents from repeated accounts | [Sanjay's handoff](HANDOFF_SANJAY.md) |
| B · Friend | Source access, model and research adapters, worker operations and recovery | B1 · validate model routes and embedding responses offline | [Friend's handoff](HANDOFF_FRIEND.md) |

## What we are building

Beacon helps one founder decide which customer problem deserves investigation. It checks permitted sources hourly subject to each source's cadence. The planned 10 AM Asia/Kolkata brief contains zero to five distinct, qualified opportunities with traceable evidence, objections and a concrete next test. All three rankings require independent firsthand accounts on two permitted platforms and credible buyer spend or purchase intent. A YC request can start research but contributes no demand vote. Keep repeated incidents, technical checks and actual customer validation distinct.

## What can run now

R1 is accepted. R2.1–R2.4 passed locally. R2.5 is open. Seven sources are registered. Only Stack Exchange has a live transport and its stored references contain IDs, links and dates. Those fields cannot support extraction of a customer's complaint. R3 needs permitted text and processing rights, a verified inference and embedding route, and pgvector. The previously tested database image lacked pgvector.

The owner wants independent development while credentials are deferred. Use the explicit A1 and B1 task prompts to request **only isolated preparation with synthetic data** ahead of acceptance. These are independently testable parts of the R3 design. Neither requires the other's code. Keep them out of runtime entry points, real data, live jobs and migrations. A general request to implement R3 still requires R2 acceptance. Stop after the requested assignment. Later rows are the ownership plan for separately requested stages.

**A placeholder set to true is unverified.** No such change was visible in the shared baseline. On a different checkout, inspect the local diff and trace the flag before launching anything. If it grants real access, labels fixtures live or bypasses checks, leave that runtime stopped and report it. Keep simulated approvals inside tests with injected fakes. Never enter fabricated grants in PostgreSQL. No key, model choice, test result or flag authorizes collection, retention, AI processing, transfer or spending.

## Division of the remaining work

Read each stage's section 8 before starting. The handoff column defines the seam to test together. Timing follows the [roadmap index](ROADMAP_INDEX.md). Within a requested stage, agree the example inputs and outputs first, then each side tests against synthetic examples until both implementations are present.

| Stage | A · Sanjay | B · Friend | Joint check before acceptance |
| --- | --- | --- | --- |
| [R2.5](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | Review redacted before/after counts, gaps, checkpoints and restart evidence | Own source verification, any approved configuration, collection, replay and worker restart | Reconcile real IDs, timestamps and deduplicated counts for at least one permitted platform and every available approved initial connector |
| [R3](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | Normalize, classify and extract problems, count incidents, cluster, merge/split and form candidates. Own labeled evaluation | Validate per-agent routes, inference and embeddings, vector storage, retrieval and withdrawal processing | Trace a permitted span through a cluster to a candidate. Test withdrawal, duplicate and false-merge cases |
| [R4](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | Resolve companies and alternatives, interpret pricing, calculate TAM/SAM/SOM and assess conflicting claims | Build permitted search, reference and finance adapters, dated observations, freshness and cache controls | Reproduce one research record and its calculations from dated primary evidence |
| [R5](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | Assess buyer, economics, distribution, MVP requirements and validation labels | Implement isolated technical checks and separate skeptic execution with independent context | A failed critical check or objection blocks the case. A technical pass never grants a customer label |
| [R6](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | Own gates, score arithmetic, ranking modes, canonical identity, material changes and reasons | Own immutable input and decision storage, version replay and independent regression cases | Replay the same results, including pending, rejected, unchanged and empty outcomes |
| [R7](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | Define report content, selection comparison, coverage and historical read views | Harden the existing scheduler, freeze, release transaction, recovery, outbox and delivery | Race retries at 10 AM IST. Distinguish poor coverage from a completed empty review. Preserve reports on delivery failure |
| [R8](roadmaps/ROADMAP-08-DASHBOARD.md) | Build all dashboard pages, owner controls, accessibility and browser journeys | Supply authenticated backend operations for sources, runs and settings, plus integration tests | Walk report to original evidence, compare history and verify denied actions server-side |
| [R9](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | Own end-to-end acceptance, UX, release checklist and decision record | Own security, capacity, budgets, queue recovery, backups, restore and operations runbooks | Separate synthetic success from live coverage. Require two usable demand platforms for full coverage. Deployment needs separate approval |

## Code and contract ownership

These are proposed locations for new code. Reuse existing patterns. No directories or scripts are implied to exist. Agree transfers in the handoffs before touching a file owned by the other person.

| Writer | Exclusive paths once the relevant stage is requested |
| --- | --- |
| A | `src/intelligence/`, `src/clusters/`, `src/market/`, `src/finance/`, `src/commercial/`, `src/distribution/`, `src/selection/`, `src/publication/`, `src/app/` except B routes below, `src/components/`, `src/views/`, `src/owner/`, `tests/browser/`, `tests/unit/product/`, `tests/integration/product/`, `HANDOFF_SANJAY.md` |
| B | `src/sources/`, `src/providers/`, `src/research/`, `src/feasibility/`, `src/challenge/`, `src/storage/`, `src/delivery/`, `src/app/api/{sources,runs,settings}/`, `workers/`, `scripts/`, `db/migrations/`, `tests/unit/platform/`, `tests/integration/platform/`, `HANDOFF_FRIEND.md` |
| A as integrator | Shared contracts, package and lockfile, environment example, shared config, test helpers, central planning and acceptance records, any unassigned paths. B supplies requested changes in B's handoff. Agree a temporary single writer for any exception |

- **Contract first.** The producer proposes a small versioned example including evidence IDs, unknown/error states and withdrawal behavior in their own handoff. The consumer records agreement or an incompatibility in theirs. A publishes the shared definition once agreed. Keep private types local until then. No cross-branch imports or parallel edits to a shared type.
- **A1/B1 integration example.** Use synthetic revision `rev-demo-01`. B validates a route and returns an embedding keyed by the input revision and embedding space, or an explicit blocked outcome. A counts incidents from reviewed provenance alone. A vector match never adds an independent buyer. Test the combined flow later with a second copy of the same incident and a withdrawn revision. Neither first task needs a shared runtime schema.
- **Database.** B serializes append-only migrations from the latest integrated number. A provides required fields, constraints, read/write roles and transaction boundaries. Never modify 001–003 or independently assign the next number. Test clean install, upgrade and repeat before integration. The migration ledger checks sorted filenames and checksums.

## Separate working environments

1. Start from the same code and plan revision in two separate clones or worktrees. Use different branches, for example `feat/Sanjay` and `feat/beacon-platform`. A branch alone does not isolate files in the same folder. Inspect `git status --short --branch` and `git rev-parse --short HEAD`. Preserve pre-existing changes. Do not reset a checkout to the baseline.
2. Each developer uses Node 24 and npm 11 with their own dependencies. On a fresh clone use `npm ci`. Run the first assignments with Vitest and synthetic inputs. No web server, worker, Docker, source keys, model downloads or owner credentials are needed for those tests.
3. On separate machines with separate local Docker engines, follow [local setup](../../README.md#9-local-development-and-configuration) independently when runtime work is needed. Provision only a fresh environment. Existing local installations keep their files and apply pending migrations before restarting. Never share `.local/`, environment files, database URLs, cookies, provider keys, Docker storage, `node_modules/`, `.next/` or build outputs. Clear inherited database and provider overrides before running local commands.
4. On one machine, the current setup reserves container `beacon_dev` and web origin `http://127.0.0.1:3000`. Separate folders still collide on these resources. Leave the existing dev stack to its owner. Use the repository's disposable test databases for the other checkout. For two persistent stacks use separate VMs with independent local Docker engines and network namespaces. Never point a second worker at the first database. Changing the web port alone is insufficient.
5. Keep credentials out of chat, commits, patches and logs. B coordinates future keys with the operator through private local configuration only after approval. The existing narrow Stack Exchange path uses unauthenticated requests. Adding a key alone will not close R2.5.

## Handoff and integration routine

- At the start read both handoffs at the latest available shared revision. Record the task ID, base, paths and current blocker in your own file. Treat absence of the other branch's changes as unknown progress.
- At the end of each window update only your own handoff with the fields below. Include proposed updates to status, decisions, blockers, index, active roadmap and validation. A consolidates both records into those six central documents during integration. B retains a separate record so both agents can work without overwriting progress. A records only evidence actually received.
- Exchange the handoffs with the corresponding changes using the team's authorized Git workflow or reviewed local patches. Files on one machine do not synchronize automatically. Do not commit, push, merge, message anyone or deploy without explicit approval. Compare changed paths before combining and resolve overlaps with the named writer.
- Test each assignment separately. At integration run both sets together, then applicable [common checks](TESTING.md) on the combined revision. Record local, synthetic, live, blocked and unrun results separately. Keep shared code compatible until both consumers migrate.
- B resumes [live verification](ROADMAP-02-EVIDENCE.md#activation-and-live-verification) only after scoped authorization. The diagnostic reads database state. Real worker collection, replay and restart still need separate evidence. A reviews that evidence before reporting R2 complete. No automatic advancement or reduction in acceptance requirements.
