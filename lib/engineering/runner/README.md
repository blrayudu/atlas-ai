# Engineering milestone runner

The runner is the deterministic orchestration layer for the engineering loop:

`Inspect -> Plan -> Implement -> Validate -> Repair -> PR -> Gate -> Merge -> Verify`

It consumes one already-approved `EngineeringTask`, increments its attempt counter, and advances through explicit stage executors. A missing executor blocks the run instead of inventing behavior or bypassing a gate.

The runner deliberately does **not** embed GitHub credentials, shell commands, model calls, or production-side effects. Those capabilities belong behind explicit stage executors and the existing autonomous merge gate. This keeps the domain runner provider-neutral and makes every side effect observable and replaceable.

The current implementation is an orchestration primitive. ENG-5 does not claim that the repository can autonomously write arbitrary code without an implementation executor; it establishes the controlled lifecycle that future execution adapters can drive.
