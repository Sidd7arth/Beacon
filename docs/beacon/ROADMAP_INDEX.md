# Beacon roadmap index

**R1 accepted · R2 local checks passed and live acceptance blocked · R3–R9 queued.** [Status](STATUS.md) · [Brief](PRODUCT_BRIEF.md) · [Requirements](PRODUCT_REQUIREMENTS.md) · [Decisions](DECISIONS.md) · [Blockers](BLOCKERS.md) · [Validation](VALIDATION_MATRIX.md)

Execute one stage at a time. The owner reviews the blueprint and explicitly requests Roadmap 1. After every stage, inspect its accepted evidence and wait for the next instruction. Five hours is a planning window, never a deadline.

| Roadmap | Depends on | Exit evidence | Status |
| --- | --- | --- | --- |
| [R1 · Platform foundation](roadmaps/ROADMAP-01-FOUNDATION.md) | Blueprint approval | [Setup, persistence, auth and jobs](ROADMAP-01-EVIDENCE.md) | Accepted |
| [R2 · Source intelligence and hourly ingestion](roadmaps/ROADMAP-02-SOURCE-INTELLIGENCE.md) | R1 | [Fixture evidence and live prerequisite](ROADMAP-02-EVIDENCE.md) | R2.1–R2.4 passed locally. R2.5 blocked |
| [R3 · Problem intelligence and evidence graph](roadmaps/ROADMAP-03-PROBLEM-INTELLIGENCE.md) | R2 | Labeled evaluation and lineage replay | Not started |
| [R4 · Market, competitor and financial intelligence](roadmaps/ROADMAP-04-MARKET-RESEARCH.md) | R3 | Claim ledger and arithmetic fixtures | Not started |
| [R5 · Commercial intelligence and Reality Check Lab](roadmaps/ROADMAP-05-COMMERCIAL-REALITY-CHECK.md) | R4 | Dossier, isolation and critic runs | Not started |
| [R6 · Opportunity selection engine](roadmaps/ROADMAP-06-SELECTION-ENGINE.md) | R5 | Versioned gate and ranking replay | Not started |
| [R7 · Operations and daily publication](roadmaps/ROADMAP-07-OPERATIONS-AND-PUBLICATION.md) | R6 | Clock, crash and outbox traces | Not started |
| [R8 · Dashboard and owner workflows](roadmaps/ROADMAP-08-DASHBOARD.md) | R7 | Browser and accessibility evidence | Not started |
| [R9 · Production readiness](roadmaps/ROADMAP-09-PRODUCTION-READINESS.md) | R8 | Release report and restore log | Not started |

## Parallel assignments

The [two-developer plan](PARALLEL_WORK.md) splits each remaining stage by file and responsibility. Start with the [A1](HANDOFF_SANJAY.md) or [B1](HANDOFF_FRIEND.md) prompt for isolated preparation. Acceptance still follows the dependencies above.

## How to resume

Use **Implement Roadmap N** to start, **Continue Roadmap N** for an unfinished gate and **Review Roadmap N** for verification. Read [engineering instructions](../../AGENTS.md), [execution pack](../Beacon_Codex_Roadmap_Execution_Pack.md), status and stage references. Inspect actual code, manifests, environment examples, worktree and [tests](TESTING.md) before edits.

R2 owns hourly ingestion. R7 hardens that coordinator and separately owns daily release. Single-source ingestion cannot prove two-platform commercial qualification. R9 ends with a release decision. Deployment is separate.

The pack lives at its supplied path. The R7 entry above resolves the pack's alternate DAILY-PUBLICATION name to the README's OPERATIONS-AND-PUBLICATION filename. Do not create a second specification.

## Design references

[Architecture](SYSTEM_ARCHITECTURE.md) · [Agent workflows](AGENT_WORKFLOWS.md) · [Data model](DATA_MODEL.md) · [Source policy](SOURCE_POLICY_MATRIX.md) · [Evaluation](OPPORTUNITY_EVALUATION.md) · [Scheduling](SCHEDULING_AND_PUBLICATION.md) · [Security, cost and reliability](SECURITY_COST_RELIABILITY.md)
