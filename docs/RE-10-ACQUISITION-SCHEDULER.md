# RE-10 — Acquisition Scheduler + Run Controls

## Purpose

Provide a tenant-scoped control plane for repeatedly invoking the existing Discovery Orchestrator without adding outbound messaging or unrestricted acquisition behavior.

## Model

`Schedule -> Eligibility -> Discovery Orchestrator -> Opportunity`

A schedule contains a business ID, frequency, acquisition policy, optional query, run limits, and lifecycle state.

Supported frequencies are `MANUAL`, `HOURLY`, `DAILY`, and `WEEKLY`.

Supported states are `ACTIVE`, `PAUSED`, and `DISABLED`.

## Guardrails

- paused or disabled schedules never execute
- future `nextRunAt` prevents execution
- optional `maxRunsPerDay` bounds execution
- existing acquisition policy still controls enabled sources and candidate limits
- scheduler only invokes discovery; it never sends outbound messages
- contactability, consent, tenant policy, source restrictions, and existing rate limits remain authoritative
- localStorage is used for the prototype; no production DB migration is introduced

## Audit

Scheduled execution and failure are recorded through the existing discovery orchestration audit boundary.

## Future production adapter

A production scheduler can later trigger this same execution boundary from a durable job system. The domain API should remain unchanged so deployment infrastructure does not become part of the discovery domain.
