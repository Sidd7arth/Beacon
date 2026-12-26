# Scheduling and publication

[Data invariants](DATA_MODEL.md) · [Selection](OPPORTUNITY_EVALUATION.md) · [Reliability](SECURITY_COST_RELIABILITY.md)

Store UTC instants plus the IANA zone Asia/Kolkata and local publication date. Determine local dates with timezone-aware library functions, never host timezone or an offset alone. The owner requires an hourly coordinator and 10:00 AM IST publication. Other times below are proposed defaults.

## Separate clocks

| When in Asia/Kolkata | Owner | Durable effect |
| --- | --- | --- |
| Every hour at minute 00 | R2 discovery | Unique UTC hour slot, eligible source jobs and skip reasons. Runs independently even at 10:00 |
| 08:30 daily | R7 preparation | Refresh shortlisted time-sensitive facts, identify stale or missing mandatory checks |
| 09:45 | R7 cutoff | Freeze candidate revisions, rights, source coverage, owner mode, ruleset and available evidence as of cutoff. Later arrivals go to the next cycle |
| 09:45–09:59 | R7 finalize | Validate, order eligible candidates, prepare private draft and alternatives. The draft is invisible to dashboard readers |
| 10:00 | R7 release | Check database time, revocations, expiry, prior publications and gates. Commit one visible report for the date and version |
| After commit | R7 delivery | Dispatch approved notification intents separately. Persist attempt receipts and failures |
| Startup and every minute | R7 recovery | Reconcile due schedule keys, missing dates, expired leases and unconfirmed delivery |

## Hourly collection

Hourly dispatch key is discovery plus scheduled UTC hour. Per-source key uses connector scope and due slot. Take a short row lock, load enabled state and permission, compute next allowed instant as the maximum of cadence, throttle, provider reset, policy holds and retry delay. Reserve quota before network work. No permitted access means log a skip, leave the cursor unchanged. Honor future backoff even on manual triggers.

At most one valid lease per scope. Lease for 90 seconds, heartbeat every 30 seconds, increase fencing epoch on reclaim. Reject commits from stale owners. Bound a run to 15 minutes, 20 pages and a fixed observation window. Continue only at the next allowed slot. Use stable IDs, overlap and page checkpoint to recover edits and equal timestamps. If a cursor expires, replay the last verified bounded window or mark a gap and request reconciliation. Do not pretend deleted or inaccessible history was collected.

After a long outage process one current due pass per source, resume from checkpoints and record missed hourly slots as coalesced. Never replay a burst of hourly polls. Retention and provider history limits may leave permanent gaps. Keep them visible.

## Publication state machine

Due → preparing → frozen → ready → published. Record blocked or failed attempts with next retry. State changes are conditional on prior version and worker lease. Draft generation and persistence are distinct from release. Publication does not depend on successful notification. A crashed worker must recover from persisted rows.

Use a single publication writer transaction per local date and version. Refuse early publication even if clocks disagree. Recheck G1–G8 against frozen inputs and current rights. Remove ineligible candidates and fill only from already reviewed eligible alternatives. Apply the saved ranking again. No new post-cutoff facts to improve eligibility. Commit report body, items, evidence and score revisions, prior comparisons, history and authorized outbox intents atomically. Unique date/version and rank constraints protect retries. Default version 1. Explicit audited correction only for a material error, preserving permitted earlier history. No silent replacement or automatic correction notifications.

| Conditions in precedence order | Visible result |
| --- | --- |
| Review failed or no trustworthy cutoff can be reconstructed | review_failed or missed, zero listed and specific reason. Never claim all candidates were checked |
| Fewer than two usable demand platforms across the review | insufficient_coverage with last usable times, missing sources and no recommendations |
| Adequate coverage but mandatory research remains open for some candidates | Exclude pending cases, show pending count and gaps. Rank only completed cases |
| No eligible new or changed opportunity after completed checks | no_qualified with reason counts, distinguish unchanged, rejected and pending. Never imply no market exists |
| One to five selected | qualified, show remaining eligible count, ranking rationale and caveats |

Usable coverage means a permitted demand platform has a successful current check within its approved cadence plus one coordinator interval or still-current lawful evidence supporting the review. A healthy empty check counts toward coverage, never as proof of demand. A failed source does not invalidate unrelated fresh evidence. YC RFS never counts. Record degraded coverage independently from outcome. A database outage prevents publication until recovery. Do not display a failure as an empty successful day.

## Recovery examples

- At 09:59:59 IST only a private draft exists. At 10:00:00 the release is due. Two workers, retries or a crash after commit return the same report ID. Target the first minute when healthy. Record actual time and lateness, never backdate.
- At 11:20 after downtime, release the day's frozen report once as late after rechecking evidence. If no draft exists, reconstruct only from timestamped inputs available by 09:45. Otherwise persist the missed or failed outcome with cause.
- For several missed days, reconcile each missing local date since schedule activation in chronological batches of seven. Use only lawful as-of inputs. Mark impossible dates missed, skip stale notifications, and record backfill time. Never borrow today's results for yesterday. Do not hold today's report behind a historical backlog. Lock candidate history to avoid a duplicate recommendation across concurrent backfills.
- A notification timeout after a possible send becomes delivery_unknown. Reconcile receipts or require operator review before resending when the provider lacks idempotency. Retry only confirmed transient failures within limits. Never promise exactly-once external delivery.

## Report contract

Store local date, version, zone, cutoff, scheduled and actual times, source and stage coverage, mode, rule and configuration revisions, outcome and optional supersession. Each item includes rank, one-line business case, segment, why now, demand and buyer references, competition and wedge, sourced market and financial facts, observed versus estimated economics, distribution, technical and human evidence, objections, missing facts, scores, gate rationale, material change, verdict and one next action. Link the detailed record. No unsupported claim may enter generated text.

Default destination is the private dashboard. Email, Telegram and Slack are optional interfaces with no configured channel. Validate channel-specific purpose, recipient, content rights and approval before activation. Prefer a minimal private link with no sensitive preview. Delivery failures remain inspectable without affecting the stored report.
