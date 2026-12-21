-- Persisted fetch cache for rate-limited public discovery sources.
--
-- Remotive advises at most ~4 API requests/day. An in-memory cache cannot
-- honour that across serverless instances, so the discovery worker stores
-- the last fetched payload per provider here and reuses it until the
-- provider's cache window expires (Remotive 6h, Remote OK 1h).
--
-- This table holds only public listing payloads (no tenant data), but it is
-- still locked down: RLS is enabled with no policies for anon/authenticated,
-- so only the service role (discovery worker) can read or write it.

create table if not exists public.source_fetch_cache (
  provider text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);

alter table public.source_fetch_cache enable row level security;

comment on table public.source_fetch_cache is
  'Last fetched public payload per discovery provider; service-role only. Used to honour provider rate guidance (e.g. Remotive ~4 requests/day) across serverless instances.';
