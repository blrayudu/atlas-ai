# RE-4 — Intent & Qualification Engine

## Goal

Turn discovered opportunities into explainably qualified opportunities/leads using tenant-configurable ideal-customer and qualification policies.

## Scope

- configurable ideal-customer profile
- deterministic intent and fit evaluation
- qualification policy evaluation
- explainable qualification decisions
- explicit opportunity-to-lead readiness boundary
- tenant-scoped local prototype repository

## Boundaries

- no production database migration
- no new discovery provider integrations
- no autonomous outbound messaging
- no unrestricted web scraping
- no silent campaign creation
- no replacement of the existing lead lifecycle

## Qualification model

Qualification combines:

1. fit — how closely the opportunity matches the tenant's ideal customer
2. intent — evidence that the prospect may be actively considering the service
3. contactability — whether contact is permitted/possible
4. completeness — whether enough identity/service information exists
5. policy — tenant-defined minimum thresholds and required signals

The engine returns an explainable decision rather than a bare boolean.

## Decision states

- `REVIEW` — insufficient evidence or policy requirements not met
- `QUALIFYING` — promising but still missing required evidence
- `QUALIFIED` — meets configured thresholds and policy requirements
- `HOT` — qualified with high intent/fit score
- `DO_NOT_CONTACT` — contactability policy forbids outreach
- `INVALID` — evidence is unusable or clearly invalid

## Prototype rule

RE-4 remains deterministic and provider-independent. AI/provider integrations may consume the engine later, but qualification policy and domain decisions remain testable without paid APIs.
