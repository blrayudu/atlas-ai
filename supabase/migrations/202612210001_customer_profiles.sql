-- PR1 foundation: production persistence for the universal customer /
-- opportunity profile (previously browser localStorage only in PR #172).
-- One profile per business; tenant isolation follows the canonical
-- is_business_owner(business_id) pattern used by every business-owned table.

create table if not exists public.customer_profiles (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  version integer not null default 1 check (version = 1),
  customer_type text not null default 'OTHER'
    check (customer_type in (
      'FREELANCER', 'AGENCY', 'MANUFACTURER', 'SUPPLIER', 'DISTRIBUTOR',
      'CONSULTANT', 'STARTUP', 'ESTABLISHED_BUSINESS', 'OTHER'
    )),
  summary text not null default '',
  offerings text[] not null default '{}',
  industries text[] not null default '{}',
  service_areas text[] not null default '{}',
  customer_segments text[] not null default '{}',
  portfolio_urls text[] not null default '{}',
  goals text[] not null default '{}',
  pricing_min numeric check (pricing_min is null or pricing_min >= 0),
  pricing_max numeric check (pricing_max is null or pricing_max >= 0),
  pricing_currency text not null default ''
    check (pricing_currency = '' or pricing_currency ~ '^[A-Z]{3}$'),
  capacity text not null default '',
  availability text not null default '',
  ideal_customer text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    pricing_min is null or pricing_max is null or pricing_max >= pricing_min
  )
);

create or replace function public.set_customer_profile_updated_at()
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

drop trigger if exists customer_profiles_set_updated_at on public.customer_profiles;
create trigger customer_profiles_set_updated_at
before update on public.customer_profiles
for each row execute function public.set_customer_profile_updated_at();

alter table public.customer_profiles enable row level security;

drop policy if exists customer_profiles_owner on public.customer_profiles;
create policy customer_profiles_owner on public.customer_profiles
for all
using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));
