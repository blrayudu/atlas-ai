# RE-90 — Lead to Appointment Workflow

Adds the first production appointment operations boundary for the Revenue Engine.

## Included
- Tenant-scoped appointment listing, creation, and status updates.
- Lead ownership validation before appointment creation.
- Future date-time validation.
- Lead status moves to `BOOKED` after successful appointment persistence.
- Owner-facing `/appointments` operations view.

## Safety
- All appointment reads and writes derive business context from the authenticated session.
- No autonomous follow-up or outbound campaign behavior is introduced.
- Existing calendar provider integrations remain unchanged; this milestone establishes the production persistence and operations boundary.
