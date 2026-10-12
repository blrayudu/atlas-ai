# Autonomous Engineering Loop

`Task -> Inspect -> Plan -> Implement -> Validate -> Repair -> PR -> Gate -> Merge -> Verify -> Next Task`

This repository-level design moves Atlas from manual PR handling toward controlled autonomous engineering. Assisted mode keeps human merges; autonomous mode permits merge only after configured gates pass and the change stays within the allowlist. Human approval remains required for secrets, billing, destructive data operations, auth, tenancy/security, safety-policy changes, real outbound communication, major architecture, and material production infrastructure.

A failed check is a repair signal, never a reason to bypass a gate. Every autonomous change must remain traceable through its task, branch, PR, validation results, merge commit, and changed files.

## Durable run state

Engineering runs and audit events are persisted through the `EngineeringRunStore` interface. The runner does not assume a database, filesystem, or provider; a durable implementation can be injected without changing the engineering domain. The in-memory store is intentionally a test/default implementation, not a claim of production durability.

## Controlled execution adapters

Side-effecting stages use explicit, allowlisted `EngineeringExecutionAdapter` capabilities. A missing adapter or a capability excluded by policy produces `BLOCKED`; it never falls back to shell commands, model calls, credentials, or direct production effects. This keeps implementation, repair, PR, gate, merge, and verification capabilities replaceable and auditable.
