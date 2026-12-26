# Agent workflows and evidence contracts

[Data model](DATA_MODEL.md) · [Evaluation](OPPORTUNITY_EVALUATION.md) · [Limits](SECURITY_COST_RELIABILITY.md) · [Source policy](SOURCE_POLICY_MATRIX.md)

## Execution boundary

A stage is a bounded task with typed inputs, allowed tools and one validated output. No recursive agent delegation. A deterministic coordinator chooses stages, not free text. The coding model selected in Codex is unrelated to the runtime catalog.

Each run binds stage, schema version, input revisions, trace, candidate, policy decisions, configuration, prompt template, model and capability versions, allowed tools, deadline and remaining budget. Output contains state, typed result, cited evidence IDs and locations, unknowns, safe failure reason, next allowable transition, usage and elapsed time. Reject undeclared fields, unknown enums, unsafe URLs, invented citations, unsupported numeric claims and out-of-range confidence. Model confidence is not measured accuracy.

| Stage and owner | Permitted input and tools | Output and stop rule |
| --- | --- | --- |
| R2 collector | Due approved connector and bounded cursor | Source revision, canonical evidence and next cursor. Isolate transport or permission failures |
| R3 triage | Permitted normalized text and revision ID, classifier only | Pain, request, workaround, comparison, neutral or unknown. Separately label firsthand, hearsay, speculation, promotion or unclear. Ignore engagement as demand |
| R3 extractor | Relevant signals and supporting spans, structured inference | Actor, job, context, barrier, consequence, workaround, buying statement and cited span per assertion. Leave unsupported fields null |
| R3 grouping | Deduplicated statements and configured embeddings, no web tools | Versioned cluster assignment with incident groups, possible matches and provenance. Route uncertain matches for review |
| R3 candidate formation | Cluster or strategic YC reference | Segment, use case, proposed solution hypothesis and research questions. Strategic leads await independent corroboration |
| R4 alternatives | Candidate, fresh allowed search and approved publisher references | Direct, indirect, open-source and manual substitutes. Resolve products to organizations. No results means incomplete search |
| R4 financial researcher | Resolved listing, company disclosures and market inputs | Timestamped financial observations, pricing, sourced assumptions and deterministic scenarios. Unavailable data stays unknown |
| R5 commercial analyst | Claims, buyer references, price and costs | Payer, value exchange, payment evidence, revenue hypothesis, economics and missing inputs |
| R5 distribution analyst | Segment, channel evidence and dependencies | First 10, 100 and 1,000 acquisition hypotheses, sales motion, constraints and falsification tests |
| R5 feasibility analyst | Documented dependencies plus isolated approved test executor | MVP boundary, access, risk, cost, separate test and validation records. Never run proposed arbitrary commands |
| R5 skeptic | Fresh context, evidence and assumptions with independent retrieval where authorized | Strongest countercase, contrary evidence, severity, unresolved blockers, what would refute it and pass, hold or reject |
| R6 selector | Validated stage results only, deterministic code | Gates, two scores, three rankings, reasons and alternatives. No model override |
| R7 editor and publisher | Frozen eligible set, restricted template or validated prose | Exact cited report content, snapshot and separate delivery intent. Reject uncited additions, use deterministic rendering of validated fields |

## Identity and clustering

Normalize encoding, whitespace, markup and language while preserving a reversible span map to permitted revisions. Namespace native IDs and canonicalize tracking parameters only. Keep original meaning, negation, currencies and dates. Group exact copies, quoted material, reposts and shared incidents before paid inference. One contributor repeating a problem does not become several buyers. Never infer identity across services from a similar name. Ambiguous independence remains unverified.

Use exact vector retrieval within the same embedding space. Proposed first pass retrieves ten nearest statements, then checks actor, job, constraint and contradictory context. Require compatible context and an evaluated threshold for automatic assignment. Until calibrated on labeled fixtures, propose links for review. A product keyword alone cannot merge clusters. Split incompatible jobs, retain aliases and audit superseded memberships. Reprocess only changed dependencies. Report precision, recall, abstentions, sample size and errors separately for each evaluated model and language.

Queue initial research for an independently repeated problem or a strategic lead with a specific question. Prioritize low-cost checks and cached evidence. Defer deeper work without a plausible segment and researchable wedge. Reopen on material evidence, correction or time-sensitive expiry, never on a timer alone for unchanged expensive synthesis.

## Claims and observations

A fact needs claim ID, subject, predicate, value with units, publisher, source type, canonical reference, publication or observation time, retrieval time, evidence revision, permitted locator, verification status, freshness expiry and confidence reason. Label unknown publication dates. Classify as sourced fact, calculation, estimate, hypothesis or unknown. Calculations point to input claims and formula versions. Where sources disagree, keep both, order by authority and recency, and block a material conclusion until reconciled.

Resolve a company using canonical domain plus issuer identifiers, distinguish brands, subsidiaries and similarly named entities. Keep listing, ticker, exchange, currency, as-of and delay status. Never derive company value from category size. [Evaluation](OPPORTUNITY_EVALUATION.md) governs formulas and freshness.

## Provider interfaces

| Interface | Request | Required response |
| --- | --- | --- |
| Structured inference | Role, approved data segments, schema, token cap, deadline | Schema candidate, provider and model ID, finish status, usage or explicit unknown |
| Embed | Ordered permitted statement IDs, text, space version and dimensions | Matching IDs, finite vectors of exact declared shape, usage |
| Search | Approved query, locale, date bounds, cursor and result cap | Lead URLs, publisher, observation time, next cursor, quota and cache rights |
| Reference reader | Approved HTTPS reference, maximum bytes and content types | Final validated URL, retrieved time, permitted evidence ranges and rights |
| Market data | Listing, exchange, date, currency and freshness requirement | Provider, value, units, market time, retrieval time, delay and license metadata or unavailable |

Common outcomes include ok, partial, not_configured, permission_required, unsupported, stale, invalid_output, rate_limited, timeout, budget_blocked and error. Never fabricate availability. Missing billing data must retain the cost reservation until reconciled.

**Routing.** The owner selects local only, hosted only or hybrid, then provider and model for each inference stage and embeddings. Validate route compatibility, residency, permissions, rate, capabilities, configuration revision and spending limits before use. Local only prohibits cloud inference and embeddings, including provider fallback. Hosted only blocks locally restricted inputs. Hybrid uses explicit assignments. Search and source collection require separate grants. Provider keys are secret references. No hardcoded model endpoint or hidden downgrade.

**Escalation.** Prefer cheap filtering and small validated models for routine extraction. A configured high-capability route can review ambiguous high-value clusters, reconcile conflicting sources or challenge a finalist within limits. A missing route leaves required work pending. Use a separate run, context and prompt for challenge. Do not pass the advocate's verdict, persuasive rationale or target scores. Share the evidence bundle and testable assumptions. Record any shared model family and correlated-error risk. A missing, stale or inconclusive challenge cannot pass.

**Isolation.** A failure blocks only dependent work. Preserve safe partial facts. A queue retry gets the same idempotency key and a new attempt ID. Refuse tool calls proposed by source content. Check all claims again before report rendering.
