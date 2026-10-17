create table if not exists public.discovery_sources (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  source_key text not null,
  name text not null,
  kind text not null check (kind in ('MOCK', 'CSV', 'API', 'PARTNER', 'PUBLIC_WEB')),
  description text not null default '',
  enabled boolean not null default false,
  status text not null default 'READY' check (status in ('READY', 'PAUSED', 'ERROR')),
  config jsonb not null default '{}'::jsonb,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, source_key)
);

create table if not exists public.discovery_runs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  source_id uuid not null references public.discovery_sources(id) on delete cascade,
  status text not null default 'REQUESTED' check (status in ('REQUESTED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'DEFERRED')),
  requested_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  discovered_count integer not null default 0 check (discovered_count >= 0),
  created_count integer not null default 0 check (created_count >= 0),
  error text
);

create index if not exists discovery_sources_business_idx on public.discovery_sources (business_id, enabled, updated_at desc);
create index if not exists discovery_runs_business_idx on public.discovery_runs (business_id, requested_at desc);
create index if not exists discovery_runs_source_idx on public.discovery_runs (source_id, requested_at desc);

alter table public.discovery_sources enable row level security;
alter table public.discovery_runs enable row level security;

create policy "discovery sources tenant access"
on public.discovery_sources for all
using (business_id = public.current_business_id())
with check (business_id = public.current_business_id());

create policy "discovery runs tenant access"
on public.discovery_runs for all
using (business_id = public.current_business_id())
with check (business_id = public.current_business_id());

create or replace function public.set_discovery_sources_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists discovery_sources_updated_at on public.discovery_sources;
create trigger discovery_sources_updated_at
before update on public.discovery_sources
for each row execute function public.set_discovery_sources_updated_at();
