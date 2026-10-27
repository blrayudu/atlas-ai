# RE-83 — Production Discovery Inbox

## Scope

Route the Opportunity Inbox discovery action through the existing tenant-scoped production source-run boundary instead of invoking the deterministic mock discovery source directly from the browser.

## Behavior

- Load enabled, `READY` discovery sources from the authenticated `/api/sources` boundary.
- Let the owner choose which ready source to run.
- Request discovery through `POST /api/sources/runs`.
- Keep execution behind the existing durable worker, source adapter, quality-gate, rate-limit, and audit boundaries.
- Surface the latest run state for the selected source.
- Keep opportunity review/approve/reject actions unchanged.

## Safety

This milestone does not add scraping, outbound messaging, autonomous source changes, new providers, or a second discovery architecture. The inbox no longer manufactures production opportunities with a client-side mock source.

## Done when

- The Opportunity Inbox never imports or executes `mockDiscoverySource` for its production discovery button.
- A discovery click requires an enabled, ready tenant source.
- The request is queued through the existing production discovery-run API.
- Provider execution remains inside the controlled worker boundary.
