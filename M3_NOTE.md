# M3 — Lead Engine

## Scope
- Lead domain model and lifecycle statuses
- Deterministic scoring/priority rules
- Browser-local repository for prototype leads
- `/leads` pipeline with search and status filtering
- Lead detail inspection
- `/demo` qualified lead capture connected to the lead repository
- Appointment simulation updates the lead to `BOOKED`

## Prototype boundary
No Supabase, production auth, paid AI, messaging, calendar, billing, or external integrations are introduced in M3.

## Validation checklist
1. Open `/demo`.
2. Complete qualification and capture a lead.
3. Open `/leads`.
4. Confirm the lead appears with score, priority, and status.
5. Search and filter the lead.
6. Open the lead detail view.
7. Simulate an appointment and confirm the lead becomes `BOOKED`.
