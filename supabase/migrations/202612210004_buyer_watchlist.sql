-- Buyer watchlist: creators/artists the user targets ("find buyers, not jobs").
-- Only user-supplied entries + public YouTube RSS signals are stored.
-- No scraped contacts, subscriber counts, or inferred private data.
create table if not exists public.buyer_watchlist (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  niche text not null default '',
  profile_url text,
  platform text not null default 'OTHER'
    check (platform in ('YOUTUBE','INSTAGRAM','WEB','OTHER')),
  channel_id text,
  contact_route text,
  notes text not null default '',
  score integer not null default 0 check (score between 0 and 100),
  last_signal jsonb not null default '{}'::jsonb,
  last_checked_at timestamptz,
  converted_lead_id uuid references public.leads(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists buyer_watchlist_business_profile_unique
  on public.buyer_watchlist(business_id, profile_url) where profile_url is not null;
create index if not exists buyer_watchlist_business_score_idx
  on public.buyer_watchlist(business_id, score desc);
alter table public.buyer_watchlist enable row level security;
drop policy if exists buyer_watchlist_owner on public.buyer_watchlist;
create policy buyer_watchlist_owner on public.buyer_watchlist
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));
