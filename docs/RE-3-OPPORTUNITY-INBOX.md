# RE-3 — Opportunity Inbox

## Goal
Give business owners a focused inbox for discovered opportunities before they become leads.

## Scope
- `/opportunities` route
- tenant-scoped opportunity feed using the existing local opportunity repository
- search and status filtering
- score and intent explanation
- source/evidence visibility
- approve/reject/convert actions
- clear distinction between opportunity review and lead management

## Prototype behavior
- Uses deterministic/local opportunity data already produced by RE-2.
- No production database migration.
- No discovery provider integration.
- No autonomous outbound messaging.
- Actions update the existing Opportunity lifecycle only.

## UX requirements
Each opportunity should make it easy to answer:
1. What was discovered?
2. Why does Atlas think it matters?
3. Where did it come from?
4. What can the owner do next?

## Actions
- Review: moves `DISCOVERED` to `REVIEWED`.
- Approve/contactable: moves an eligible opportunity to `CONTACTABLE`.
- Reject: moves it to `LOST`.
- Convert: uses the existing opportunity-to-lead boundary and records the resulting `leadId`.

Conversion remains an explicit owner action in RE-3; autonomous qualification belongs to RE-4.

## Validation
The inbox is intentionally local/deterministic in RE-3. Production persistence and autonomous qualification remain later milestones.
