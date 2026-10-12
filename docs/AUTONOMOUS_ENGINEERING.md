# Autonomous Engineering Loop

## Purpose

Atlas uses a staged engineering loop so implementation can become increasingly autonomous without allowing engineering automation to bypass product, security, communication, or data-safety boundaries.

The loop is:

`Task -> Inspect -> Plan -> Implement -> Validate -> Repair -> PR -> Gate -> Merge -> Verify -> Next Task`

The repository remains the source of truth. An engineering agent is an implementer and operator of approved work, not the product owner.

## Operating modes

### Assisted

The agent may inspect the repository, implement a focused task, create a branch, open a pull request, and repair CI failures. A human performs the merge.

### Autonomous engineering

The agent may perform the same steps and merge a pull request automatically when every configured gate passes and the change is inside the allowed scope.

### Human-gated

A human decision is required when the change affects credentials, billing, destructive data operations, authentication/authorization, safety policy, real outbound communication, or a major architecture decision.

The mode must never weaken application-level safety controls.

## Standard loop

1. **Inspect**
   - Read `AGENTS.md` and the relevant product/architecture/database/roadmap material.
   - Inspect current `main` and existing implementations before editing.
   - Confirm the task belongs to the active milestone.

2. **Plan**
   - Define the smallest safe slice.
   - Identify files to add/change.
   - Identify validation required for the slice.

3. **Implement**
   - Work from a focused feature branch.
   - Keep provider-specific integrations behind interfaces.
   - Do not add secrets or unnecessary dependencies.

4. **Validate**
   - Run the repository lint and production build checks.
   - Run focused tests when present or when the slice introduces testable behavior.
   - Inspect the actual CI result rather than assuming success.

5. **Repair**
   - If validation fails, inspect the real failure, make the smallest correction, and validate again.
   - Do not hide, weaken, or bypass a failing gate.

6. **Pull request**
   - Open a focused PR against `main`.
   - Describe scope, safety boundaries, validation, and known limitations.

7. **Gate**
   - Required CI checks must pass.
   - The PR must not contain a prohibited change category.
   - The branch must be mergeable without rewriting history.

8. **Merge**
   - Autonomous mode may merge only after all gates pass.
   - Human-gated changes remain open for explicit approval.

9. **Verify**
   - Confirm GitHub reports the PR as merged.
   - Record the merge commit.
   - Confirm `main` is the new source of truth before beginning the next task.

10. **Continue**
    - Select the next approved milestone/task.
    - Never invent a new product milestone merely because the previous task completed.

## Autonomous merge policy

The default autonomous merge allowlist is intentionally narrow:

- application code that stays within the approved milestone
- deterministic prototype logic
- unit/integration tests
- documentation
- non-destructive developer tooling
- provider-neutral interfaces and adapters that preserve existing safety boundaries

The following categories require a human gate:

- secrets, credentials, API keys, or environment configuration containing secrets
- billing, payments, purchases, or financial transfers
- destructive database migrations or irreversible data operations
- authentication or authorization changes
- changes that weaken tenancy isolation
- changes that weaken contact, consent, safety, rate-limit, or audit controls
- activation of real outbound communication
- production infrastructure changes with material availability/security impact
- major architecture or product-scope changes

## Failure policy

A failed check is a repair signal, not a reason to bypass the check.

Repeated failures should stop the loop rather than produce an unbounded sequence of speculative commits. The agent should surface the exact blocker for human review.

## Audit expectations

Every autonomous change should be traceable through:

- task or milestone identifier
- feature branch
- pull request
- validation results
- merge commit
- changed files

The engineering loop must not make product behavior less auditable than the manual workflow it replaces.
