# RE-10 — Revenue Engine Scale & Autonomous Acquisition Foundation

## Goal

Extend Atlas from a collection of revenue-engine capabilities into a coherent, scalable acquisition system that can discover permitted opportunities, prioritize them, and move them through qualification, engagement, conversion, and revenue attribution without bypassing tenant policy or compliance controls.

## Lifecycle

`Source -> Discovery Run -> Opportunity -> Intent/Fit -> Qualification -> Engagement -> Follow-up -> Appointment -> Customer -> Revenue`

## Scope

### 1. Acquisition orchestration
- Coordinate existing discovery, qualification, follow-up, revenue, intelligence, and optimization domains.
- Keep each domain independently testable and replaceable.
- Provide a single tenant-scoped orchestration boundary rather than duplicating domain logic.

### 2. Source adapters
- Support explicit adapters for approved APIs, customer-provided data, licensed/partner sources, permitted public data, and inbound activity.
- Record source capabilities, freshness, rate limits, usage constraints, and allowed operations.
- Never bypass authentication, CAPTCHAs, access controls, platform restrictions, or terms of service.

### 3. Opportunity prioritization
- Reuse existing explainable opportunity scoring and qualification policies.
- Rank opportunities using deterministic, auditable rules.
- Preserve identity, duplicate, contactability, and consent state.

### 4. Controlled automation
- Use `Trigger -> Eligibility -> Policy -> Action -> Audit Event`.
- Reuse existing follow-up guardrails, usage limits, rate limits, and audit boundaries.
- No unrestricted autonomous campaigns or silent production policy changes.

### 5. Scale boundary
- Define durable job/run abstractions for discovery and acquisition work.
- Define retry/idempotency boundaries before adding distributed workers.
- Define observability and failure states.
- Keep the first implementation provider-neutral and runnable without paid AI APIs.

## Non-goals

- No unrestricted internet scraping.
- No broad unsolicited messaging.
- No automatic production policy promotion.
- No new paid AI requirement.
- No replacement of existing receptionist, lead, conversation, appointment, auth, billing, audit, or security domains.
- No production database migration unless a separately approved data requirement proves necessary.

## Acceptance criteria

1. One tenant-scoped orchestration path can move an opportunity through discovery, qualification, controlled engagement, and revenue attribution using existing domain interfaces.
2. Every automated action remains policy-controlled, rate-limited, auditable, cancellable, and contactability-aware.
3. Source-specific constraints remain explicit at the adapter boundary.
4. Repeated jobs/actions are idempotent and safely retryable.
5. Failure states are observable and do not silently lose opportunities or trigger uncontrolled outbound actions.
6. Existing production functionality remains unchanged outside the RE-10 scope.
7. CI lint/build passes before merge.
