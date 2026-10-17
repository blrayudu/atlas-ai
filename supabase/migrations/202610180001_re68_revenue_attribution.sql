create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  name text,
  email text,
  phone text,
  status text not null default 'ACTIVE'
    check (status in ('ACTIVE', 'INACTIVE', 'LOST')),
  converted_at timestamptz not null default now(),
  external_reference text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customers_business_id_updated_at_idx
  on public.customers(business_id, updated_at desc);

create unique index if not exists customers_business_id_external_reference_idx
  on public.customers(business_id, external_reference)
  where external_reference is not null;

create table if not exists public.revenue_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  type text not null
    check (type in (
      'OPPORTUNITY_CREATED',
      'LEAD_CREATED',
      'FOLLOW_UP_EXECUTED',
      'APPOINTMENT_BOOKED',
      'CUSTOMER_CONVERTED',
      'REVENUE_REALIZED',
      'REFUND'
    )),
  occurred_at timestamptz not null default now(),
  opportunity_id uuid references public.opportunities(id) on delete set null,
  lead_id uuid references public.leads(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  follow_up_action_id text,
  source text,
  channel text,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  currency text not null default 'INR',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists revenue_events_business_id_occurred_at_idx
  on public.revenue_events(business_id, occurred_at desc);

create index if not exists revenue_events_business_id_customer_id_idx
  on public.revenue_events(business_id, customer_id);

create index if not exists revenue_events_business_id_lead_id_idx
  on public.revenue_events(business_id, lead_id);

create table if not exists public.revenue_attributions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  revenue_event_id uuid not null references public.revenue_events(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  lead_id uuid references public.leads(id) on delete set null,
  model text not null check (model in ('FIRST_TOUCH', 'LAST_TOUCH', 'LINEAR')),
  touchpoint_event_id uuid not null references public.revenue_events(id) on delete cascade,
  attributed_amount numeric(14,2) not null default 0 check (attributed_amount >= 0),
  share numeric(8,6) not null default 0 check (share >= 0 and share <= 1),
  reason text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists revenue_attributions_dedupe_idx
  on public.revenue_attributions(revenue_event_id, model, touchpoint_event_id);

create index if not exists revenue_attributions_business_id_idx
  on public.revenue_attributions(business_id, created_at desc);

create or replace function public.set_customer_updated_at()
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

drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at
before update on public.customers
for each row execute function public.set_customer_updated_at();

alter table public.customers enable row level security;
alter table public.revenue_events enable row level security;
alter table public.revenue_attributions enable row level security;

create policy customers_owner on public.customers
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));

create policy revenue_events_owner on public.revenue_events
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));

create policy revenue_attributions_owner on public.revenue_attributions
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));
