# Atlas AI Agent Rules

## Role
This repository is the canonical source of truth for Atlas AI. Coding agents are implementers, not product owners.

## Before changing anything
1. Read `README.md`.
2. Read `PRODUCT_SPEC.md`.
3. Read `ARCHITECTURE.md`.
4. Read `DATABASE.md` for data-related work.
5. Read `ROADMAP.md` and identify the active milestone.
6. Inspect the existing repository before creating or modifying files.
7. Read `docs/AUTONOMOUS_ENGINEERING.md` and `.github/atlas-autonomy.yml` when operating the engineering loop.

## Non-negotiable rules
- Work only on the requested milestone/task.
- Do not redesign the product without an explicit architecture decision.
- Do not replace an existing implementation just because you prefer another approach.
- Keep code modular and replaceable.
- Never put secrets in source code, client bundles, Git history, or committed `.env` files.
- Never expose server-side API keys to the browser.
- Prototype functionality must work without paid AI APIs unless the task explicitly says otherwise.
- Do not add unnecessary dependencies.
- Do not silently change database schema.
- Do not silently change authentication, authorization, tenancy, or security behavior.
- Do not delete working features to make a task easier.

## Git discipline
- `main` is the stable branch.
- Prefer a focused branch for implementation work.
- Keep commits small and descriptive.
- Never force-push or rewrite history unless explicitly requested.
- Before reporting completion, run the relevant build/tests and report failures honestly.

## Implementation discipline
- Inspect first.
- Plan briefly.
- Implement the smallest safe change.
- Validate.
- Report changed files, tests run, known issues, and next step.

## Autonomous engineering discipline
- Automation may execute only the approved task; it is not a product owner.
- A failed validation gate must be repaired or surfaced, never bypassed.
- Autonomous merging is limited by `.github/atlas-autonomy.yml` and must not weaken application safety controls.
- Secrets, billing, destructive data operations, authentication/authorization, tenancy/security, safety policy, real outbound communication, major architecture, and material production infrastructure changes remain human-gated.
- After any autonomous merge, verify the merged state and merge commit before continuing.

## Prototype architecture principle
The demo implementation should use local/mock data and deterministic behavior where possible. Future Supabase, LLM, messaging, calendar, and billing integrations must be introduced behind interfaces so the prototype can be upgraded without rewriting the UI.
