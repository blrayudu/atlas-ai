# RE-66 — Production Opportunity Inbox

## Scope

Wire `/opportunities` to the authenticated production Opportunity API.

## Done

- Opportunity listing uses `GET /api/opportunities`.
- Search and status filters use server-side production queries.
- Review, approve, and reject use the production `PATCH` boundary.
- Synthetic development discovery is persisted through the production `POST` boundary instead of localStorage.
- The page no longer reads or writes the demo opportunity repository.
- Lead conversion remains explicitly deferred until a production lead conversion boundary exists; no second client-side lead store is introduced.

## Safety

No credentials, secrets, outbound messaging, campaign automation, or database schema changes are introduced.
