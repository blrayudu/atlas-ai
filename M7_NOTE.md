# M7 — Production Backend

## Implemented

- Supabase SSR/browser client adapters
- Auth session refresh middleware
- Authenticated application session helpers
- Supabase business repository adapter
- Initial production PostgreSQL schema
- Multi-tenant `business_id` ownership model
- Row-level security policies for all production tables
- Auth-user profile trigger
- Server-only service-role environment slot
- `.env.example` for local Supabase configuration

## Security boundary

The browser only receives the Supabase project URL and anonymous key. The service-role key is server-only and is not used by browser code. Business creation derives `owner_id` from the authenticated Supabase user rather than accepting it from the client.

## Setup

1. Create a Supabase project.
2. Apply `supabase/migrations/202610080001_m7_initial_schema.sql` using the Supabase SQL editor or migration workflow.
3. Copy the project URL and anon key into local environment variables using `.env.example` as the template.
4. Configure Supabase Auth providers as needed. Email/password can be enabled without changing the Atlas application architecture.
5. Do not commit real environment values.

## Prototype compatibility

The existing prototype remains local/deterministic. M7 adds the production infrastructure boundary without replacing the prototype repositories or requiring Supabase credentials during CI.

## Not included in M7

- Production login/signup UI
- Real LLM provider
- WhatsApp/email/calendar integrations
- Billing
- Public AI endpoints or rate limiting
- Deployment configuration

Those belong to later milestones unless explicitly pulled forward.
