# RE-70 — Revenue Intelligence Foundation

## Goal
Turn the production revenue event stream into a deterministic intelligence surface that tells a business owner where the funnel is leaking and where revenue efficiency is strongest.

## Scope
- Expose the existing provider-neutral revenue intelligence engine through an authenticated production API.
- Keep intelligence deterministic and explainable; recommendations must be derived only from persisted production revenue events.
- Surface funnel, channel, source, and actionable recommendation data without fabricating attribution.
- Keep tenant isolation enforced by the authenticated business boundary.
- Add no outbound automation, campaigns, scraping, or external AI/provider dependency.

## Acceptance criteria
- Authenticated business can request a revenue intelligence snapshot.
- Snapshot is scoped to the authenticated business.
- Funnel and performance metrics are calculated from production revenue events.
- Recommendations include severity, reason, expected impact, and confidence.
- Empty/low-volume data produces safe zero-state output rather than speculative recommendations.
- Existing revenue dashboard and APIs remain unchanged.
