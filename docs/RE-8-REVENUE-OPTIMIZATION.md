# RE-8 — Revenue Optimization / Experimentation

## Goal

RE-8 turns RE-7 intelligence into bounded, measurable experiments. Atlas can define optimization experiments, deterministically assign subjects to variants, measure revenue outcomes, and produce an explainable recommendation to continue, promote, or stop.

## Flow

`Intelligence -> Experiment Definition -> Deterministic Assignment -> Revenue Measurement -> Guardrails -> Recommendation -> Explicit Business Approval`

## Included

- Tenant-scoped experiment definitions.
- Bounded optimization levers for follow-up channel, timing, and sequence.
- Deterministic variant assignment so the same subject stays on the same variant.
- Minimum sample-size guardrails.
- Primary metrics for customer conversion, revenue per opportunity, and revenue per touchpoint.
- Minimum-lift guardrail before a promotion recommendation.
- Explainable recommendations with confidence, reason, and expected impact.
- Local prototype repository using localStorage.
- Audit boundary for experiment lifecycle and recommendation review.

## Safety boundaries

- Experiments are advisory until explicitly approved by the business.
- No automatic production policy promotion.
- No automatic message sending.
- No contactability or tenant-policy bypass.
- No unrestricted web scraping.
- No broad unsolicited campaigns.
- No paid AI dependency.
- No production database migration.

## Guardrails

- At least two variants are required for analysis.
- Variants must reach the configured minimum sample size before a strong comparison is considered.
- Promotion requires the winning variant to beat control by the configured minimum lift.
- Stopped experiments produce no promotion recommendation.
- Revenue is measured from recorded revenue events; the optimizer does not invent revenue.

## Next milestone

RE-9 — Production Optimization Controls / UI integration, after the experiment model is validated.
