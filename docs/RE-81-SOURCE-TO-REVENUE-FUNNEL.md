# RE-81 — Source-to-Revenue Funnel

## Scope

Expose one owner-facing view of the existing discovery-to-revenue path without changing source execution, qualification policy, conversion behavior, or revenue attribution rules.

## Funnel

1. Discovered opportunities
2. Accepted opportunities
3. Qualified opportunities
4. Converted opportunities
5. Attributed net revenue

## Implementation

- Reuses the existing tenant-scoped `/api/sources/performance` boundary.
- Adds `/sources/funnel` as the owner-facing funnel view.
- Shows aggregate funnel totals and per-source stage conversion rates.
- Keeps revenue attribution tied to source-produced opportunities.
- No new providers, scraping, outbound messaging, automatic source changes, or deployment changes.

## Safety

RE-81 is read-only. It does not mutate sources, opportunities, conversions, or revenue events.
