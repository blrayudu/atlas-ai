# Atlas AI Database

Supabase PostgreSQL is the production database. The schema is defined by the
migrations in `supabase/migrations/` (17 files, applied in filename order) —
this document describes them; it is not a separate source of truth. Whether
every migration is applied to a given Supabase project cannot be verified
from this repo and must be checked in the Supabase dashboard / migration
history before relying on production behaviour.

## Tenant model

- One signed-in user (`auth.users`) owns one or more `businesses` rows
  (`businesses.owner_id = auth.uid()`). The app resolves the current tenant
  server-side in `lib/auth/tenant.ts` (earliest owned business) and never
  trusts a client-supplied business id.
- Every business-owned table carries `business_id` directly, except
  `messages`, which is tenant-owned through its parent `conversations` row.
- `public.is_business_owner(target_business_id)` is the canonical ownership
  check used by Row Level Security policies.
- A trigger (`handle_new_auth_user`, security definer) provisions the user and
  their first business workspace at signup. The public widget resolves a
  business through `get_widget_context(widget_public_key)` (granted to
  `anon`/`authenticated`, returns only public business fields) — the widget
  key is an identifier, not a credential for tenant data.

## Row Level Security

- RLS is enabled on every table below.
- `users`: select/insert/update own row only (`id = auth.uid()`).
- `businesses`: owner-only policies (`owner_id = auth.uid()`).
- Business-owned tables: owner policies of the form
  `using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id))`.
  The launch migration (`202610290001_launch_tenant_isolation.sql`)
  additionally enables RLS and (re)creates a `tenant_owner_all` policy on
  **every** public table that has a `business_id` column, so a new
  business-owned table cannot accidentally ship without isolation, plus a
  `messages_owner` policy scoped through the parent conversation.
- `audit_logs`: business owners can read their own logs; writes go through
  the `record_audit_log` function.
- The service-role client (`lib/supabase/service.ts`) bypasses RLS and is
  server-only. Every call site must scope queries by `business_id`
  explicitly (the job worker and discovery-run infrastructure do); audit new
  call sites before adding them.
- Team/multi-user access does not exist yet: isolation is owner-only.

## Tables by migration

### `202610080001_m7_initial_schema.sql` — core workspace
`users`, `businesses`, `ai_agents`, `knowledge_base`, `leads`,
`conversations`, `messages`, `appointments`, `automations`, `usage`,
`subscriptions`. Business-owned tables get `business_id` indexes and owner
RLS policies; `set_updated_at()` / `is_business_owner()` helpers defined here.

### `202610090001_m9_7_tenancy_auth.sql` — tenancy & widget
Adds `businesses.widget_public_key` (unique) and
`businesses.widget_allowed_origins`; signup provisioning trigger
(`handle_new_auth_user`) and `get_widget_context()`.

### `202610090002_m10_1_usage_plans.sql` — plans & usage
One subscription per business (unique index), `plan_limits()`,
`ensure_business_entitlements()`, `get_usage_snapshot()`, `consume_usage()`.
Entitlements exist in schema; billing is not activated by this alone.

### `202610090003_m10_3_billing.sql` — billing fields (dormant)
Adds Stripe customer/subscription ids (unique), `current_period_end`,
`cancel_at_period_end` to `subscriptions`; `apply_subscription_state()`.
No billing flow is enabled without explicit activation and credentials.

### `202610090004_m10_4_audit_monitoring.sql` — audit
`audit_logs` (business-scoped, owner-read RLS) and `record_audit_log()`.

### `202610160001_re62_opportunities.sql` — opportunity inbox
`opportunities`: discovered opportunities per business with status,
evidence/scoring fields and a unique `(business_id, duplicate_key)` index
for dedupe; owner RLS; `set_opportunity_updated_at()` trigger.

### `202610160002_re67_production_leads.sql` — lead conversion
Adds `service`, `preferred_time`, `notes` to `leads`;
`convert_opportunity_to_lead()` moves an opportunity into the CRM pipeline.

### `202610180001_re68_revenue_attribution.sql` — revenue
`customers`, `revenue_events`, `revenue_attributions` (deduped), all
business-scoped with owner RLS. Dashboard/revenue figures must come from
these real records only.

### `202610180002_re70_job_queue.sql` + `202610180003_re71_job_worker.sql` — jobs
`job_queue` with idempotency key per business, ready/running indexes,
`claim_job_queue_jobs()` (atomic claim), `result` jsonb, and
`recover_stale_job_queue_jobs()` for crashed workers. Owner RLS; the worker
itself runs server-side with the service role and scopes by `job.business_id`.

### `202610180004_re72_customer_import.sql` — CSV import
Adds `leads.import_key` (unique per business) plus email/phone indexes for
import dedupe.

### `202610180005_re73_source_registry.sql` — discovery sources
`discovery_sources` (per-business source configuration, enabled flag) and
`discovery_runs` (run history per source), tenant RLS policies.

### `202610180006_re77_source_health_guardrails.sql`
Adds rate/health guardrails to `discovery_sources`
(`min_interval_seconds`, `daily_run_limit`, `consecutive_failures`,
`last_error`, `last_success_at`) and `request_discovery_run()`.

### `202610180007_re78_discovery_quality_gates.sql`
Adds quality gates to `discovery_sources` (`min_opportunity_score`,
`require_identity`, `require_evidence`) and `rejected_count` on runs.

### `202610270001_re79_source_performance.sql`
Performance indexes only (opportunities/revenue/runs by source).

### `202610290001_launch_tenant_isolation.sql`
Blanket RLS hardening described above (every `business_id` table +
`messages` through conversations).

### `202612210001_customer_profiles.sql` — universal customer profile (PR1)
`customer_profiles`: one row per business (`business_id` primary key, FK to
`businesses` with cascade delete). Typed columns mirroring the domain
profile in `lib/profiles/customer-profile.mjs`: `customer_type` check
constraint (FREELANCER/AGENCY/MANUFACTURER/SUPPLIER/DISTRIBUTOR/CONSULTANT/
STARTUP/ESTABLISHED_BUSINESS/OTHER), `summary`, text-array lists
(`offerings`, `industries`, `service_areas`, `customer_segments`,
`portfolio_urls`, `goals`), pricing (`pricing_min`/`pricing_max` numeric ≥ 0,
max ≥ min, `pricing_currency` empty or `^[A-Z]{3}$` — currency is never
guessed), `capacity`, `availability`, `ideal_customer`, timestamps with an
`updated_at` trigger. RLS enabled with `customer_profiles_owner` policy via
`is_business_owner(business_id)`. Accessed server-side through
`lib/profiles/server-repository.ts` (cookie-scoped client, so RLS applies)
behind `GET/PUT /api/workspace/profile`; onboarding creates the initial row.
Until this migration is applied to a project, the API returns
`503 PROFILE_STORAGE_UNAVAILABLE` and the UI falls back to honestly-labelled
browser storage.

### `202612210002_source_fetch_cache.sql` — persisted source fetch cache (PR2)
`source_fetch_cache`: one row per discovery provider (`provider` primary
key, `payload` jsonb, `fetched_at`). Holds only public listing payloads so
rate-limited sources (Remotive ~4 requests/day guidance, Remote OK) are
fetched once per cache window across all serverless instances, not once
per instance. RLS enabled with no anon/authenticated policies — service
role (discovery worker) only. Until applied, adapters fall back to their
in-memory cache.

### `202612210003_lead_pipeline_outreach.sql` — lead pipeline + outreach (PR3)
`leads` gains `opportunity_id` (unique per business where set — conversion
dedupe), `evidence` jsonb, `contact_route`, `contactability`,
`stage_changed_at`, `follow_up_at`. New `lead_stage_events` (stage history
with timestamps) and `outreach_drafts` (tone/channel/subject/body,
DRAFT/APPROVED/ARCHIVED, `approved_at`) — both RLS owner policies via
`is_business_owner`. `convert_opportunity_to_lead` now preserves evidence
and contact route and records the initial stage event. Outreach drafts are
approval-gated and never auto-sent. Until applied, leads list falls back to
legacy columns and outreach APIs return honest 503.

## Rules for schema changes

- Migrations are additive and ordered; never edit an applied migration.
- Every new business-owned table must have `business_id`, RLS enabled, and an
  owner policy in the same migration (the launch blanket policy is a safety
  net, not a substitute).
- No secrets in migrations or seed data. Demo/synthetic data must be labelled
  and must never be inserted as if it were real customer data.
- Schema/auth/tenancy changes are human-gated per `AGENTS.md`.
