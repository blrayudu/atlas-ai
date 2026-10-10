# RE-5 — Autonomous Follow-up Engine

## Goal

RE-5 adds the policy-controlled automation layer that can plan and execute bounded follow-up actions for qualified opportunities/leads.

## Flow

`Trigger -> Eligibility -> Policy -> Usage/Rate Guard -> Scheduled Action -> Channel Adapter -> Audit Event`

## Included

- Tenant-scoped follow-up policies.
- Explicit triggers: qualified opportunity, hot opportunity, no response, and appointment pending.
- Eligibility checks for tenant, status, contactability, lead boundary, enabled channels, and cooldown.
- Bounded follow-up sequences with a maximum number of steps.
- Channel-aware action types for Email, WhatsApp, and Website.
- Pause and stop controls.
- Deterministic prototype action planning/execution.
- Usage and rate-limit guard boundary.
- Local prototype action/audit repositories.
- Channel executor interface so real providers can be connected without changing the domain.

## Safety boundaries

- No unrestricted web scraping.
- No broad unsolicited campaigns.
- No action may bypass tenant policy, channel permissions, contactability, usage limits, or rate limits.
- `DO_NOT_CONTACT`, `NOT_CONTACTABLE`, and non-eligible opportunities cannot enter a follow-up sequence when the policy requires contactability.
- Production provider execution remains behind adapters and existing server-side integration boundaries.
- Prototype execution is deterministic/mock and does not require paid AI APIs.
- Existing production database schema is not changed in RE-5.

## Pause/stop behavior

Pause changes planned actions to `PAUSED` without deleting their audit history. Stop changes planned/paused actions to `STOPPED` and records a reason.

## Next milestone

RE-6 — Revenue Attribution.
