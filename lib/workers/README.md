# Autonomous workers

RE-20 adds a worker runtime boundary so scheduled or queued work can execute without a dashboard page being open.

## Flow

`enqueue -> due queue -> worker handler -> completed | retry | failed`

Worker jobs are tenant-scoped with `businessId`, have bounded attempts, and remain explicit about lifecycle state.

## Safety

- Workers execute only registered job types.
- Jobs are scoped to a business ID and never inferred from dashboard state.
- Retries are bounded by `maxAttempts` and delayed with `retryAt`/`runAfter`.
- The worker runtime does not send communications by itself; communication still passes through the approved engagement execution boundary.
- The local store is a prototype adapter. Production persistence and a real scheduler/queue should be introduced behind the same interfaces.

## Runtime boundary

`runDueWorkerJobs()` is intentionally independent of React and dashboard routes. A future server scheduler can invoke this function without changing worker handlers or job contracts.
