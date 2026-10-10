# RE-6 — Revenue Attribution

## Goal

RE-6 makes revenue a first-class outcome of the Atlas opportunity-to-conversion lifecycle. Atlas can record commercial outcomes and explain which eligible opportunity, lead, appointment, and follow-up touchpoints contributed to that outcome.

## Flow

`Opportunity -> Lead -> Follow-up / Appointment -> Customer -> Revenue Event -> Attribution -> ROI`

## Included

- Tenant-scoped revenue event types.
- Revenue outcomes for realized revenue and refunds.
- Deterministic attribution models: first touch, last touch, and linear.
- A bounded 90-day attribution window.
- Explainable attribution records with an explicit reason for each allocation.
- Revenue and conversion metrics, including ROI when a cost basis is supplied.
- Local prototype repositories for revenue events and attribution records.
- Audit event boundary for revenue recording and attribution calculation.

## Attribution rules

- Attribution never crosses business tenants.
- Touchpoints must belong to the same opportunity or lead as the revenue event.
- Touchpoints must occur before the revenue event and inside the 90-day window.
- First-touch assigns all eligible revenue to the earliest touchpoint.
- Last-touch assigns all eligible revenue to the latest touchpoint.
- Linear attribution divides revenue equally across all eligible touchpoints.
- Zero-value revenue events do not create attribution records.

## Safety boundaries

- Revenue data is tenant-scoped and must not be mixed across businesses.
- Attribution does not create new contacts or send messages.
- No unrestricted web scraping.
- No broad unsolicited campaigns.
- No policy or contactability bypass.
- No paid AI dependency.
- Prototype storage uses localStorage only; production persistence remains behind the existing server-side data boundary.
- No production database migration is included in RE-6.

## Production boundary

Production adapters can later translate provider, CRM, payment, booking, and follow-up events into the normalized revenue event model. The attribution engine remains deterministic and provider-agnostic.

## Next milestone

RE-7 — Revenue Intelligence / Optimization.