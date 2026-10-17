# RE-73 — Discovery Source Registry & Run Control

## Goal
Make Atlas discovery sources explicit, tenant-scoped, auditable, and controllable before adding real external source adapters.

## Scope
- Source registry domain types and repository boundary
- Tenant-scoped source configuration persistence
- Source enable/disable controls
- Discovery run records with bounded lifecycle states
- Authenticated `/sources` surface for business owners
- Authenticated source/run API boundaries
- Deterministic/mock source remains the only executable discovery provider

## Safety
- No unrestricted scraping
- No external provider credentials in client code
- No autonomous outbound communication
- No real third-party source adapter in this milestone
- Server-side tenant authorization only
- Run execution remains explicit and bounded

## Acceptance
1. Owner can see configured discovery sources.
2. Owner can enable/disable an approved source configuration.
3. Owner can inspect recent discovery runs and their status.
4. Source/run data is tenant-scoped with RLS.
5. Existing opportunity and lead flows remain stable.
