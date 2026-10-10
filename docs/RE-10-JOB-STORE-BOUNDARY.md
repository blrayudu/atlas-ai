# RE-10 — Discovery Job Store Boundary

## Purpose

The durable discovery job lifecycle is intentionally separated from its persistence mechanism. This keeps scheduler and orchestration code provider-neutral while allowing the prototype storage implementation to be replaced by a durable database or queue-backed store later.

## Boundary

`Scheduler -> Discovery Job API -> DiscoveryJobStore -> Persistence`

The scheduler owns eligibility and orchestration policy. The job API owns lifecycle transitions. The store owns retrieval and persistence of job records.

## Current implementation

The default store uses browser `localStorage` so the feature remains runnable without a production database migration or paid service. Callers can inject another `DiscoveryJobStore` implementation for tests or a future durable backend.

## Contract

A store must support:

- listing jobs
- lookup by job ID
- lookup by idempotency key
- saving a complete job record

Lifecycle semantics remain in `lib/discovery/jobs.ts`; persistence adapters must not bypass status transitions or scheduler policy.

## Future durable backend

A Supabase/database implementation can replace the local-storage adapter without changing scheduler call sites. A distributed worker can then consume the same job boundary after durable persistence and claiming semantics are separately introduced.

## Safety

- tenant/business scoping remains on the job record
- existing schedule eligibility remains authoritative
- idempotency remains explicit
- failed jobs remain retryable through the lifecycle API
- no outbound messaging is introduced
- no unrestricted scraping or provider bypass is introduced
- no production database migration is required by this slice
