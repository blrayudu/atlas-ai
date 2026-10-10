# RE-10 Discovery Orchestrator

## Scope

This slice adds the tenant-scoped orchestration boundary that selects enabled discovery sources, applies acquisition policy, runs bounded discovery, normalizes opportunities through the existing Discovery Engine, deduplicates candidates across sources, and records an auditable run outcome.

## Boundaries

- Discovery remains source-adapter based and provider-agnostic.
- Source adapters declare capabilities and allowed operations.
- Acquisition policy is tenant-scoped and cannot bypass contactability or consent rules.
- Discovery may create opportunities but never sends outbound messages.
- Existing qualification, follow-up, revenue, intelligence, and optimization safeguards remain authoritative.
- The prototype remains deterministic/local and works without paid AI.
- No production database migration is introduced.
- No unrestricted web scraping or platform-restriction bypass is introduced.

## Orchestration flow

`Policy -> Source Registry -> Adapter Eligibility -> Bounded Discovery -> Existing Opportunity Ingestion -> Cross-source Dedup -> Audit`
