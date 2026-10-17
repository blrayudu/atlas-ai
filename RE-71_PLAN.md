# RE-71 — Job Worker Execution Foundation

## Goal
Turn the durable job queue into a controlled worker contract without introducing autonomous outbound communication.

## Scope
- Add a service-role repository boundary for claiming and updating queued jobs.
- Add bounded, provider-neutral job handlers for the existing queue kinds.
- Make worker execution deterministic and auditable through explicit handler results.
- Recover stale RUNNING jobs safely so interrupted workers do not strand work forever.
- Keep execution tenant-scoped and server-side.
- Keep outbound messaging, campaigns, scraping, and external provider calls disabled.

## Acceptance criteria
- A worker can claim a bounded batch of ready jobs using the existing service-role-only claim function.
- Each supported job kind resolves through an explicit handler registry.
- Successful handlers mark jobs SUCCEEDED with completion metadata.
- Handler failures persist FAILED state and an actionable error without throwing away the job payload.
- Stale RUNNING jobs can be returned to PENDING within bounded retry limits.
- Unknown job kinds fail safely rather than executing arbitrary code.
- No client-facing endpoint can invoke the worker or service-role database operations.
