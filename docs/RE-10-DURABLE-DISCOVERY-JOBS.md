# RE-10 — Durable Discovery Job Boundary

## Purpose

Introduce a provider-neutral job/run boundary between the acquisition scheduler and discovery orchestration so scheduled work has explicit lifecycle, retry, and idempotency semantics before a future distributed worker is introduced.

## Model

`Schedule -> Job -> Discovery Orchestrator -> Opportunity`

A discovery job is tenant-scoped and records:

- schedule ID
- idempotency key
- lifecycle status
- attempt count
- creation/start/completion timestamps
- failure reason

## Lifecycle

`QUEUED -> RUNNING -> COMPLETED | FAILED | CANCELLED`

Failed jobs may be retried through the same job boundary. Completed, running, and cancelled jobs are not executed again for the same idempotency key.

## Prototype persistence

The prototype stores jobs in `localStorage`, matching the existing acquisition scheduler prototype. This is intentionally a repository boundary; a future durable queue or database adapter can replace it without changing the scheduler/orchestrator contract.

## Safety

- tenant/business ID remains attached to every job
- scheduler eligibility remains authoritative
- existing acquisition policy remains authoritative
- discovery still uses the existing source adapter/orchestrator boundaries
- no outbound messaging is introduced
- no unrestricted scraping or provider bypass is introduced
- no production database migration is introduced
- no paid AI dependency is introduced
