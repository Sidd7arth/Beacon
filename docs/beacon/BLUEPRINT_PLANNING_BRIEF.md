# Beacon blueprint and nine roadmaps

Beacon should help a founder decide which real customer problems deserve investment. The blueprint will give a future session enough context to execute one roadmap at a time and prove when it is complete.

## In scope

- Plan a clean rebuild using the [execution pack](../Beacon_Codex_Roadmap_Execution_Pack.md), [engineering contract](../../AGENTS.md) and [product overview](../../README.md).
- Limit Roadmap 2 discovery to Hacker News, GitHub, Stack Exchange, YC Requests for Startups, Reddit, X and Product Hunt. Prioritize the first four where permitted. Show access and configuration status for each. YC requests can start research but cannot establish demand.
- Consider opportunities across sectors, from solo businesses to ventures that need outside capital. Assess commercial potential, whether a founder can bootstrap the business, and how the work fits the owner's resources. Flag unknown resources instead of guessing.
- Support three configurable ranking modes. All three use the same evidence requirements and mandatory qualification rules.
- Support local, hosted and hybrid AI. Let the owner select the provider and model for each agent, including a separate embedding model. No specific provider or spending is approved.
- Separate hourly discovery from the 10:00 AM Asia/Kolkata report. Respect each source’s cadence and publish zero to five qualified opportunities. Repeat a selection only when new evidence materially changes the assessment.
- Trace each selection to permitted evidence, market research, commercial and technical checks, independent criticism and separate scores for attractiveness and confidence.
- Specify the architecture, PostgreSQL data model, source permissions, cost controls and failure handling. Distinguish verified facts, proposals and blocked integrations.
- Define nine ordered roadmaps with testable gates, work windows, handoffs and a requirement-to-test matrix. Stop before Roadmap 1.

## How the daily shortlist works

| Mode | How Beacon orders qualified opportunities |
| --- | --- |
| Overall | Rank by commercial potential and show bootstrap feasibility and personal fit alongside it. |
| Balanced | Favor a mix of business types when enough qualify. Leave categories empty if necessary. |
| Personalized | Prioritize opportunities that match the owner's skills, capital and available time. |

**Proposed default.** Start in Overall mode. Use the owner's saved mode at the report cutoff to select up to five distinct opportunities. Preserve the mode and reasons in the report history. Let the owner compare all three rankings in the dashboard without changing a published report.

For example, if twelve opportunities qualify, at most five appear in the report. All twelve remain available for comparison. If only two qualify, every mode has at most two to show.

## Strict commercial verification

Every ranking mode requires both checks before an opportunity can appear in the daily shortlist. High scores cannot override either check.

1. **Independent demand on at least two platforms.** Trace the same customer problem to independent firsthand evidence on two or more permitted platforms. Reposts, copies of the same incident, unverified independence and YC requests cannot provide corroboration.
2. **Credible evidence of spending or willingness to pay.** Link the buyer and the problem to documented spending on a solution or workaround, or to explicit purchase intent. A vendor's price list, complaints and engagement counts alone cannot establish this. Keep reported intent separate from actual purchases and from validation of the proposed product.

**Example for testing.** Suppose two unrelated teams on different platforms report the same reconciliation problem. A vendor's advertised subscription price leaves the candidate pending. A credible account from one team that it pays for a workaround can satisfy the spending check. The candidate still needs to pass the remaining research, feasibility, scoring and independent review checks.

**Roadmap impact.** Roadmap 2 can demonstrate ingestion with one available authorized platform. Roadmap 3 must preserve the origin and independence of each account. Roadmap 5 records the buyer evidence. Roadmap 6 enforces both checks. Roadmap 7 rechecks both at publication in case evidence expired or was withdrawn. Roadmap 9 must distinguish tests using fixtures from proof of live qualification.

## Proposed report coverage rules

| Situation at the cutoff | Proposed report at 10 AM IST |
| --- | --- |
| A source failed, but current, permitted evidence from at least two platforms still supports a candidate. | Show the candidate if it passes all checks. Disclose the coverage gap. |
| Fewer than two demand platforms have usable evidence across the entire review. | Report insufficient coverage. Keep candidates pending and show which evidence is missing. |
| The review finished and nothing passed. | Report zero qualified opportunities and show the coverage reviewed. |
| The review could not run. | Report a failed review. Leave the shortlist empty and show the cause. |

## How AI configuration works

The owner chooses a deployment mode for inference, then assigns a compatible model and provider to each agent. Source connectors and research services have their own access controls. Choosing a mode grants no new permissions.

| Mode | What can run |
| --- | --- |
| Local only | All inference and embeddings stay on owner-controlled infrastructure. |
| Hosted only | Each agent uses an approved hosted provider. Data that cannot leave the local environment stays blocked. |
| Hybrid | Each agent has an explicit local or hosted assignment. An example is local extraction and hosted independent review. |

The worker checks permissions before passing a record to a model. It validates the extracted problem, buyer statement and evidence references against the source. Deterministic rules count independent platforms and enforce the publication checks. A model cannot grant permission or waive a check.

**Proposed failure behavior.** If the reviewer uses a hosted model and one record cannot be sent to it, withhold that record. If the remaining permitted evidence cannot support the review, mark it pending. A missing credential, exhausted budget or unavailable model must also be visible. Never switch providers silently or let an incomplete review through.

**Proposed audit trail.** Record the effective provider, model, configuration version, permissions decision, usage and result for each stage. Keep keys outside these records. Separate embeddings by model and version so a model change cannot silently mix incompatible vectors.

## Blueprint delivery plan

The deliverable is a local documentation set. Preserve the existing engineering contract and execution pack. Link the existing pack from its actual path and reconcile differences in roadmap file names so each stage has one authoritative file.

1. Check the workspace again, verify remaining official references and summarize findings, assumptions and conflicts before editing the specifications.
2. Document requirements, system boundaries, agent responsibilities, data ownership, source permissions, evaluation, scheduling, security, cost and recovery. Mark recommendations and external blockers explicitly.
3. Write nine roadmaps. Each will include scope, prerequisites, ordered tasks, likely files, contracts, tests, approval gates, risks, five-hour work windows, completion criteria and the handoff to the next stage.
4. Check dependency order, requirement coverage, links, scoring totals, evidence rules, publication edge cases and approval boundaries. Record the results, blockers and exact resume point. Stop for blueprint review.

| Stage | What the roadmap must demonstrate |
| --- | --- |
| 1. Foundation | A protected owner workspace, persistent PostgreSQL data and a worker start from a clean setup. |
| 2. Ingestion | Authorized sources run at permitted intervals, resume from checkpoints and avoid duplicates. |
| 3. Problems | Independent evidence survives extraction, deduplication and clustering with its original references. |
| 4. Market research | Competitor claims are sourced. Public market cap, disclosed private valuations and reproducible market sizing stay separate. |
| 5. Commercial review | Buyer, spending, acquisition, feasibility and skeptical review are traceable. Technical checks stay separate from customer validation. |
| 6. Selection | Strict gates apply before any ranking mode. Decisions, rejections and material changes can be reproduced. |
| 7. Publication | A separate daily job persists one report per date and version, handles outages and isolates notification failures. |
| 8. Dashboard | The owner can inspect evidence, compare rankings, configure agents and review history against real backend records. |
| 9. Release readiness | End-to-end checks, cost limits, security, recovery and a restore rehearsal support a release decision. Deployment requires separate approval. |

## Deferred

Consider additional discovery sources after the original seven have been addressed. Revisit access, coverage and costs before expanding. One later candidate is the [US Consumer Financial Protection Bureau](https://www.consumerfinance.gov/data-research/consumer-complaints/). Its complaint data can reveal recurring issues in financial services, but cannot establish prevalence or willingness to pay.

## Current workspace

Before planning, the workspace had three documents and empty source, worker and test directories. It has no Git metadata, application manifest or test commands.

## Research findings

Checked on 26 December 2026. No live integrations have been tested.

- [Demand-Finder's project notes](https://github.com/Sidd7arth/Demand-Finder/blob/ddb6587de161112613c26b287914f1bcd1e87583/replit.md) describe a daily brief and a preference for ideas without competitors. Beacon can use the brief and detail views as references. A crowded market can qualify when evidence supports a viable way to compete.
- [Stack Exchange API terms](https://stackoverflow.com/legal/api-terms-of-use) require visible attribution. Check [revision licenses](https://stackoverflow.com/help/licensing) and [request limits](https://api.stackexchange.com/docs/throttle) before treating it as a candidate for live ingestion. Permission to send content to AI providers remains unverified.
- [YC terms](https://www.ycombinator.com/legal/) and [GitHub usage restrictions](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions) leave commercial collection for a private report unresolved. Roadmap 2 requires real, permitted records. Mock tests alone cannot clear its live gate.
- [Product Hunt](https://api.producthunt.com/v2/docs), [Reddit](https://redditinc.com/policies/data-api-terms) and [X](https://docs.x.com/developer-terms/agreement) require separate checks for commercial rights, access and cost. Keep them disabled until the relevant conditions are met.
- **Proposed scheduling design.** Run a separate TypeScript worker alongside a [Next.js application](https://nextjs.org/docs/app/getting-started/deploying). Use PostgreSQL for jobs and publication history. [pg-boss can collapse several missed schedules into one job](https://pgboss.io/api/scheduling#catch-up-after-an-outage). Check for missing report dates on restart and periodically. Enforce one report per local date and version, record the actual publication time and flag missing historical evidence.
- [Ollama supports local operation with cloud features disabled](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features), [structured extraction](https://docs.ollama.com/capabilities/structured-outputs) and [embeddings](https://docs.ollama.com/api/embed). Model quality, hardware capacity and processing rights remain unverified.
- [Brave Search storage rights](https://brave.com/search/api/) and [Financial Modeling Prep licensing](https://site.financialmodelingprep.com/terms-of-service) need review before any provider can support stored reports. No paid service is selected.

## External checks before live operation

- Verify permissions independently for collection, storage, model processing and display. Live commercial qualification needs two authorized demand platforms. A single platform can exercise ingestion but cannot prove qualification.
- Verify provider terms, hardware, credentials, costs, data rights and live connectivity before enabling services. The blueprint will define replaceable interfaces and leave unapproved providers unselected.
- Confirm an always-on host and database before promising on-time operation. A sleeping host can only recover missed work after restart.

## Planning handoff

On 26 December 2026 the owner authorized writing and checking the blueprint only. This brief records the interview. Use the [roadmap index](ROADMAP_INDEX.md), [decisions](DECISIONS.md) and [current status](STATUS.md) for execution. Roadmap 1 needs a separate instruction.

## Out of scope

Application code, scaffolding, dependency installation, paid commitments, external writes, deployment and roadmap implementation require separate instructions.
