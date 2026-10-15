create table if not exists public.opportunities (
  id uuid primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  status text not null,
  source jsonb not null default '{}'::jsonb,
  source_reference text,
  source_url text,
  discovered_at timestamptz not null,
  updated_at timestamptz not null default now(),
  name text,
  email text,
  phone text,
  location text,
  service_intent text,
  summary text not null,
  signals jsonb not null default '[]'::jsonb,
  evidence jsonb not null default '[]'::jsonb,
  score integer not null default 0 check (score between 0 and 100),
  score_explanation text not null,
  duplicate_key text,
  lead_id uuid references public.leads(id) on delete set null,
  contactability text not null default 'UNKNOWN'
    check (contactability in ('UNKNOWN', 'CONTACTABLE', 'NOT_CONTACTABLE', 'DO_NOT_CONTACT')),
  created_at timestamptz not null default now()
);

create index if not exists opportunities_business_id_updated_at_idx
  on public.opportunities(business_id, updated_at desc);

create index if not exists opportunities_business_id_status_idx
  on public.opportunities(business_id, status);

create unique index if not exists opportunities_business_id_duplicate_key_idx
  on public.opportunities(business_id, duplicate_key)
  where duplicate_key is not null;

create or replace function public.set_opportunity_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists opportunities_set_updated_at on public.opportunities;
create trigger opportunities_set_updated_at
before update on public.opportunities
for each row execute function public.set_opportunity_updated_at();

alter table public.opportunities enable row level security;

create policy opportunities_owner on public.opportunities
for all
using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));
