# RE-71 Worker Execution

The worker is intentionally server-only and bounded.

## Trigger
`POST /api/internal/jobs/worker`

Required header:
`x-atlas-worker-secret: <ATLAS_WORKER_SECRET>`

The endpoint processes at most 10 jobs per invocation. It is not exposed through the public UI and returns `401` without the server-held secret.

## Execution rules
- `DISCOVERY_RUN` is acknowledged but deferred until an approved source adapter is selected.
- `INTELLIGENCE_REFRESH` computes a deterministic revenue-intelligence snapshot from persisted production revenue events.
- `FOLLOW_UP_EXECUTION` is rejected because outbound follow-up is not enabled by RE-71.
- Unknown job kinds fail safely.
- Worker failures retry within the queue's existing `max_attempts` bound.
- Stale running leases are returned to `PENDING` after a bounded timeout.

The worker never accepts a business ID from the request body and never exposes the service-role client to browser code.
