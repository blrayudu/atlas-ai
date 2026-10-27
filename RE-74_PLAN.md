# RE-74 — Approved Discovery Adapter Execution

## Goal
Turn the RE-73 source/run controls into a safe, executable discovery path for the deterministic MOCK source only.

## Scope
- Provider-agnostic discovery adapter contract.
- Deterministic MOCK adapter with bounded fixture output.
- Queue requested discovery runs through the existing job worker.
- Persist discovered opportunities and run outcomes with tenant scope.
- Keep external API, partner, public-web, and autonomous outbound execution disabled.

## Acceptance
1. A business can request a run for an enabled MOCK source.
2. The request creates a durable job with an idempotency key.
3. The worker executes the MOCK adapter and persists normalized opportunities.
4. Discovery run status/counts reflect the execution result.
5. Non-MOCK source kinds remain deferred and perform no external calls.
6. Existing opportunity, lead, revenue, and source controls remain stable.
