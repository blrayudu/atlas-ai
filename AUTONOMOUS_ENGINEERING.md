# Autonomous Engineering Loop

`Task -> Inspect -> Plan -> Implement -> Validate -> Repair -> PR -> Gate -> Merge -> Verify -> Next Task`

This repository-level design moves Atlas from manual PR handling toward controlled autonomous engineering. Assisted mode keeps human merges; autonomous mode permits merge only after configured gates pass and the change stays within the allowlist. Human approval remains required for secrets, billing, destructive data operations, auth, tenancy/security, safety-policy changes, real outbound communication, major architecture, and material production infrastructure.

A failed check is a repair signal, never a reason to bypass a gate. Every autonomous change must remain traceable through its task, branch, PR, validation results, merge commit, and changed files.
