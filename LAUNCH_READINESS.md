# Atlas AI Launch Readiness

RE-100 is the final launch-readiness gate for the current Revenue Engine roadmap.

## Automated gate

The repository validates these conditions through `npm run validate:launch`, which is included in `npm run validate:engineering`:

- required production health, authentication/tenant, and billing surfaces exist
- CI and engineering-validation workflows are present
- required production environment variables are documented in `.env.example`
- no real `.env` or other secret environment file is tracked in Git
- lint and production build remain required engineering gates

The automated gate checks repository readiness only. It does not claim that external services are configured or healthy.

## Human production gate

Before enabling a production launch, an owner must verify the real deployment environment:

1. **Deployment** — production deployment is healthy and serving the intended `main` commit.
2. **Authentication** — sign-in works and an authenticated user resolves to the correct business/workspace.
3. **Tenant isolation** — production Supabase RLS and server-side business context prevent cross-tenant access.
4. **Core lifecycle** — Opportunity → Lead → Conversation → Qualification → Appointment → Customer → Revenue works with real tenant data.
5. **Sources** — only approved/configured sources are enabled; discovery remains bounded and auditable.
6. **Billing** — Stripe keys, price IDs, webhook configuration, checkout, portal, subscription state, and usage limits are verified with the real Stripe/Supabase configuration.
7. **Communication** — real email/WhatsApp/calendar providers are enabled only where explicitly configured and approved; no uncontrolled outbound campaign is enabled.
8. **Health** — `/api/health` returns `ok` against the production Supabase environment.
9. **Observability** — audit logs, job state, usage metering, and failure visibility are available to the operator.
10. **Rollback** — the operator knows the last known-good deployment and the rollback procedure before launch.

## Explicit non-goals

RE-100 does not introduce a new billing provider, database migration, authentication model, discovery mechanism, scraping path, autonomous outbound campaign, or material deployment change.

## Launch decision

**Automated repository gate:** enforced by CI.

**Production launch:** human approval required after the external-service checklist above is verified.
