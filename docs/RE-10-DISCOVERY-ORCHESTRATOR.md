# RE-10 Discovery Orchestrator

## Scope

This slice defines the tenant-scoped orchestration boundary that selects enabled discovery sources, applies acquisition policy, runs bounded discovery, normalizes opportunities, deduplicates candidates, and records an auditable run outcome.

## Rules

- Discovery is source-adapter based and provider-agnostic.
- Source adapters must declare capabilities and usage constraints.
- Acquisition policy is tenant-scoped and cannot bypass contactability or consent rules.
- Discovery may create opportunities, but must not send outbound messages.
- Existing qualification, follow-up, revenue, intelligence, and optimization safeguards remain authoritative.
- Prototype behavior remains deterministic/local and works without paid AI.
- No production database migration is introduced by this slice.
- No unrestricted web scraping or platform-restriction bypass is introduced.
