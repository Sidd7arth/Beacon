# Product requirements

[Founder workflow](PRODUCT_BRIEF.md) · [Validation matrix](VALIDATION_MATRIX.md) · [Roadmap index](ROADMAP_INDEX.md)

The following 45 requirements are the release baseline. Each ID maps to a concrete exercise in its owning roadmap and to an evidence record in the matrix. Functional and operational obligations apply from their first use. R9 rechecks them together. No test result is implied.

## Product contract

- **Owner and purpose.** Private intelligence for one founder across all sectors. Make commercial potential, bootstrap feasibility and personal fit separately inspectable. A profile gap is unknown. The [architecture](SYSTEM_ARCHITECTURE.md) governs server authorization.
- **Scope.** The [seven-source policy](SOURCE_POLICY_MATRIX.md) governs R2. Hourly discovery respects individual cadence. The [agent workflow](AGENT_WORKFLOWS.md) supports local, hosted and hybrid inference with explicit per-agent models and separate embeddings.
- **Decision.** The [evaluation rules](OPPORTUNITY_EVALUATION.md) require two independent demand platforms and credible spending or willingness to pay, then all remaining gates. Overall, Balanced and Personalized rank only qualifying candidates. A crowded market may pass.
- **Publication.** The [daily workflow](SCHEDULING_AND_PUBLICATION.md) selects zero to five at 10:00 AM Asia/Kolkata. No repeated unchanged opportunity, fabricated facts, hidden coverage failure or dependence on notification success.
- **Quality.** The [data model](DATA_MODEL.md) and [safety and reliability rules](SECURITY_COST_RELIABILITY.md) govern retention, integrity, audit, transparent failure, observability, cost and recovery. No mock production metrics, automatic prospect contact, purchase or deployment.

## Traceable requirements

### [R1 · Platform foundation](roadmaps/ROADMAP-01-FOUNDATION.md)

- **R1.1** Validate configuration and support clean local startup.
- **R1.2** Preserve durable PostgreSQL state with versioned migrations.
- **R1.3** Protect owner operations and audit changes.
- **R1.4** Run durable bounded jobs and expose health.
- **R1.5** Establish testable engineering and cost controls.

### [R2 · Source intelligence and hourly ingestion](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md)

- **R2.1** Expose all seven original connectors and truthful policy state.
- **R2.2** Respect independent source cadence and isolate failures.
- **R2.3** Ingest incrementally and handle revisions.
- **R2.4** Enforce retention, provenance and deletion.
- **R2.5** Prove live collection for available permitted sources.

### [R3 · Problem intelligence and evidence graph](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md)

- **R3.1** Preserve meaning and provenance during extraction.
- **R3.2** Avoid counting copies as independent customers.
- **R3.3** Make clustering reversible and measurable.
- **R3.4** Enforce model boundaries across all modes.
- **R3.5** Demonstrate the permitted processing chain.

### [R4 · Market, competitor and financial intelligence](roadmaps/ROADMAP-04-MARKET-RESEARCH.md)

- **R4.1** Verify competitor identity and time-sensitive prices.
- **R4.2** Keep claims attributable and refreshable.
- **R4.3** Separate public and private financial concepts.
- **R4.4** Reproduce market sizing.
- **R4.5** Show a complete research trace.

### [R5 · Commercial intelligence and Reality Check Lab](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md)

- **R5.1** Require commercial evidence linked to a relevant payer.
- **R5.2** Compute economics in compatible periods.
- **R5.3** Explain distribution and founder requirements.
- **R5.4** Separate technical results from commercial validation.
- **R5.5** Require independent criticism.

### [R6 · Opportunity selection engine](roadmaps/ROADMAP-06-SELECTION-ENGINE.md)

- **R6.1** Score deterministically and enforce both thresholds.
- **R6.2** Enforce all gates before ranking.
- **R6.3** Treat competition and feasibility fairly.
- **R6.4** Order the same population in three modes.
- **R6.5** Suppress unchanged repeats and explain changes.

### [R7 · Operations and daily publication](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md)

- **R7.1** Separate hourly and daily schedules.
- **R7.2** Publish exactly one stored report per date and version.
- **R7.3** Report incomplete and empty days honestly.
- **R7.4** Reconcile missed dates and preserve history.
- **R7.5** Isolate notification failures.

### [R8 · Dashboard and owner workflows](roadmaps/ROADMAP-08-DASHBOARD.md)

- **R8.1** Trace the daily report to original evidence.
- **R8.2** Operate discovery, problems and pipeline.
- **R8.3** Present research and validation without conflation.
- **R8.4** Manage operations, models and selection settings.
- **R8.5** Make every screen usable with real service responses.

### [R9 · Production readiness](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md)

- **R9.1** Reproduce clean release artifacts.
- **R9.2** Prove security, permission and deletion boundaries.
- **R9.3** Prove hard spending and queue bounds.
- **R9.4** Verify backup and operational recovery.
- **R9.5** Demonstrate end-to-end release evidence, including the distinction between live coverage and a positive fixture.

## Boundaries and change control

R1 creates reusable safeguards. R2 implements the only hourly coordinator. R3 owns extraction, R4 owns sourced market facts, R5 owns business assessments and skeptical review, R6 owns final decisions and R7 owns release. R8 presents those decisions without recalculating them. Never postpone safety to R9. Extend the matrix on approved scope changes and preserve historical versions.

Excluded from this release are multiple tenants, public sharing, unsolicited outreach, new discovery families, self-initiated spending and production launch. A passing technical check cannot establish customer validation. See [decisions](DECISIONS.md) for proposed defaults requiring review.
