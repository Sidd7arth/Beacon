# Opportunity evaluation

[Requirements](PRODUCT_REQUIREMENTS.md) · [Workflows](AGENT_WORKFLOWS.md) · [Publication](SCHEDULING_AND_PUBLICATION.md)

The owner chose strict commercial verification and three ranking modes. The pack supplies the commercial weights and starting thresholds. The evidence weights, anchors, windows and ordering below are **proposed v1 defaults** for blueprint review. Store and approve changes as new ruleset versions. Never adjust a rule to fill space.

## Qualification before ranking

Record each gate as pass, pending or fail with reason code, evidence revisions, reviewer or deterministic check, evaluation time and what would change the outcome. Evaluate every applicable gate. Missing or stale mandatory proof means pending. A confirmed disqualifier means fail. Either excludes selection. Reject takes precedence over pending, preserve all reasons.

| Gate | Minimum passing evidence | Exclusion example |
| --- | --- | --- |
| G1 Problem | Specific segment, job, recurring pain and material consequence with permitted firsthand references | Generic trend or strategic thesis alone |
| G2 Independent demand | At least two independent originating platforms, contributors and incidents supporting the same problem and segment, current at cutoff and publication | Same incident syndicated twice, two subreddits, two GitHub repositories, uncertain independence or YC request |
| G3 Payment | Traceable buyer in the segment describes actual comparable spend or explicit credible buying intent tied to this job. Identify payer role, use and purchase context such as a budget, amount or procurement step | List price, votes, generic praise, stated annoyance or assumed savings |
| G4 Market and distribution | Checked alternatives, documented pricing search, reachable first buyer, credible channel, differentiated entry and plausible economics with limitations | An incumbent count alone cannot fail this gate. No accessible route can |
| G5 Feasibility | Bounded MVP, dependencies, legal data path, costs, technical risks and evidence for critical uncertainties. Test decisive technical claims or hold | Essential API forbidden or critical test pending |
| G6 Independent challenge | Separate current challenge with contrary evidence sought, residual risks and explicit pass | Missing review, unresolved critical objection or independent rejection |
| G7 Scores and integrity | Commercial ≥70 and evidence ≥65, valid complete ruleset, cited claims and no prohibited evidence | High commercial score cannot offset weak evidence or any failed gate |
| G8 Novelty of decision | First publication for canonical candidate or a cited material change since last published version | Cosmetic changes, recency alone or reordering |

Count platform families from original references, never the search provider. Stack Exchange sites count together. A credible buyer account may also supply one independent demand observation. A second platform's pricing page does not establish a second demand account. Without usable identifiers or reviewed evidence of independence, hold. No customer outreach to fill missing evidence.

## Score computation

For each dimension record grade 0–4, rubric rationale, supporting and contrary evidence, missingness, evaluator and ruleset. Use integer arithmetic. Score = sum(weight × grade) / 4. Compare unrounded values, display up to two decimals. Validate unique known dimensions, integer nonnegative weights totaling 100 per score, grades and required reason fields. Reject incomplete configuration. Unknown inputs receive zero credit with an unknown flag. Never silently renormalize. Distinguish unavailable from genuinely inapplicable checks.

Grade 0 means unsupported or contradicted, 1 a weak indication, 2 one relevant supported case, 3 corroborated and current, 4 strong independently checked support meeting the rightmost column. Intermediate ratings must explain the missing strength. Version the mapping. The evidence score measures support, not probability of success.

### Commercial attractiveness

| Dimension | Weight | Strong support |
| --- | ---: | --- |
| Problem severity | 12 | Repeated costly disruption with quantified consequence |
| Demand frequency and momentum | 10 | Recurring independent incidents across comparable observation periods |
| Willingness to pay | 13 | Multiple specific buying decisions or credible budgets |
| Existing spending and monetization | 12 | Comparable recurring purchases and clear value exchange |
| Market size and commercial potential | 10 | Reproducible segment estimate survives conservative assumptions |
| Distribution feasibility | 12 | Proven channel access and plausible acquisition cost |
| Competitive positioning | 8 | Verified unmet segment need and durable advantage |
| Technical feasibility | 8 | Critical dependencies tested with permission |
| Customer reachability | 7 | Identifiable buyer and reachable initial adopters |
| Scalability and margins | 8 | Positive conservative contribution and realistic delivery capacity |
| **Total** | **100** | |

### Evidence confidence

| Dimension | Weight | Strong support |
| --- | ---: | --- |
| Platform and incident independence | 18 | Several independent origins with duplicate review |
| Firsthand evidence | 15 | Specific direct accounts with context and traceable statements |
| Contributor diversity | 10 | Distinct affected buyers across organizations |
| Source quality and recency | 12 | Fresh authoritative records, edits reconciled |
| Research completeness | 12 | Mandatory fields checked, uncertainty and disconfirmation documented |
| Competitor verification | 10 | Primary dated feature and price references for relevant alternatives |
| Financial reliability | 13 | Traceable current applicable figures, units and reproducible input ranges |
| Technical test coverage | 10 | Decisive assumptions exercised with reproducible results |
| **Total** | **100** | |

A market without listed competitors can score well on relevant financial evidence without a market cap. A missing applicable observation is disclosed and reduces support. It blocks selection if the case relies on it. Example fixture with every grade 3 yields 75 on each score. Removing independent demand still bars selection.

## Ranking and updates

Canonicalize by segment, job, outcome and substitutable solution. Link related variants, merge only reviewed duplicates and preserve prior publication identity across aliases. Compare with the last published evidence set. A new independent buyer, a verified change in price, a new access constraint or a decisive test is material only when it changes a gate, verdict, economics, risk or recommended action. Store old and new IDs, the delta and its effect. A changed model, changed ranking preference or repost alone cannot trigger republication.

1. Filter gates and deduplicate before ranking. Sort **Overall** by commercial descending, confidence descending, latest material evidence descending, stable canonical ID ascending. Use Overall as the proposed initial mode.
2. **Balanced** uses Overall order within each capital/operating class. Classify as bootstrap if a solo launch is defensible, capital-intensive if external capital or infrastructure is essential, growth otherwise when a team is necessary. Unknown stays explicit. Take one from each known class ordered by best remaining candidate, repeat until full or exhausted. Fill remaining places from unknowns by Overall order. No mandatory class quota.
3. **Personalized** compares stated requirements with an owner profile. For skills, time and capital use 2 for meets, 1 for unknown, 0 for known gap. Sort by sum descending then Overall. Explain gaps and unknowns. When profile is absent show fit unavailable, require profile setup before activating this mode. Never infer wealth or qualifications.
4. Select at most five across the saved mode. Record rank, nearest excluded alternative and decisive comparison. Preserve all qualified alternatives in the private pipeline. Comparing views never republishes.

Use BUILD for a qualified case with decisive technical checks passed and credible delivery path. Use VALIDATE FIRST for other qualified cases, naming the nonblocking uncertainty. Use INVESTIGATE FURTHER for pending research and REJECT for failed cases. Keep qualified but unselected and unchanged cases distinct from rejection. Neither positive verdict asserts traction.

## Market facts and estimates

| Concept | Required observation | Proposed freshness at publication |
| --- | --- | --- |
| Demand and payment | Permitted original, incident and observed date, status and source | Demand within 90 days, payment within 180 days. Unknown dates do not qualify |
| Product features and prices | Official dated tier, region, terms, unit, billing period and currency | Recheck price after 7 days, features after 30 days or on change |
| Public equity market cap | Resolved issuer, ticker, exchange, currency, provider, value, market time, retrieval, delayed or unknown delay flag | Refresh before use. Require latest completed trading session or later timestamp using verified exchange calendar. Otherwise label stale or unavailable |
| Private valuation | Explicit disclosed amount, currency, date, pre/post-money basis if known, credible disclosure | Dated historical fact only. Recheck latest claim within 30 days. Funding raised is separate |
| Market sizing | Geography, segment, annual price, buyer counts, horizon, sources and assumption ranges | Review at 90 days or material input change. Show original data vintage |

Use decimal arithmetic. Keep separate currencies unless a licensed dated FX rate, direction and source are stored. Show low, base and high scenarios with input references. Never infer a real-time valuation for a private firm. A missing input yields insufficient data, never fabricated zero.

- TAM = all eligible buyers × annual revenue per buyer.
- SAM = reachable buyers within product and geographic constraints × comparable annual revenue per buyer.
- SOM = min(serviceable buyers, reachable leads × conversion, delivery capacity) × comparable annual revenue per buyer at the stated horizon. Floor fractional buyers. Validate nonnegative inputs, conversion in [0,1] and nested populations.
- **Synthetic arithmetic fixture.** At 120 currency units per year, 10,000 potential and 2,000 serviceable buyers imply 1,200,000 TAM and 240,000 SAM. With 500 leads, 10% conversion and capacity 40, annual SOM at year one is 4,800. These are test inputs only.

## Commercial reality and test labels

Record user, payer, approver, alternative, pricing basis, recurrence, serving costs and distribution dependencies. For each of 10, 100 and 1,000 customers specify buyer segment, channel, permission, sales motion, funnel assumptions, cost, bottleneck and falsifying observation. Label strategies and projections as hypotheses.

- Per-period gross margin = (revenue − direct cost) / revenue for positive revenue. Unit contribution = net unit price − variable unit cost. Break-even units = ceiling(fixed period costs / positive unit contribution). Otherwise report no finite break-even.
- CAC = attributable acquisition cost / new paying customers. Simple subscription contribution LTV = monthly contribution / monthly churn only under a stated stable cohort model, positive churn ≤1 and consistent periods. Undefined denominators stay unknown. Distinguish observed cohorts from scenarios.
- Keep independent, timestamped labels. **not_tested** means no applicable test. **desk_researched** requires a cited research record. **source_verified** requires an inspected primary reference. **demand_corroborated** requires G2. **technical_check_passed** requires an observed bounded run. **prototype_tested** requires a versioned prototype, procedure and result. **customer_interviewed** requires an actual consented interview record. **pilot_completed** requires a real pilot outcome. **commercially_validated** requires verified paid use of the proposed product. Never promote one label automatically into another.
