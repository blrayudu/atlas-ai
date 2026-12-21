-- PR3: lead pipeline timestamps, evidence/contact preservation,
-- follow-up reminders and outreach drafts (approval-gated, never auto-sent).
alter table public.leads
  add column if not exists opportunity_id uuid references public.opportunities(id) on delete set null,
  add column if not exists evidence jsonb not null default '[]'::jsonb,
  add column if not exists contact_route text,
  add column if not exists contactability text not null default 'UNKNOWN'
    check (contactability in ('UNKNOWN','CONTACTABLE','NOT_CONTACTABLE','DO_NOT_CONTACT')),
  add column if not exists stage_changed_at timestamptz not null default now(),
  add column if not exists follow_up_at timestamptz;

-- One lead per opportunity per business: database-level conversion dedupe.
create unique index if not exists leads_business_opportunity_unique
  on public.leads(business_id, opportunity_id) where opportunity_id is not null;
create index if not exists leads_business_follow_up_idx
  on public.leads(business_id, follow_up_at) where follow_up_at is not null;

create table if not exists public.lead_stage_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  from_stage text,
  to_stage text not null,
  created_at timestamptz not null default now()
);
alter table public.lead_stage_events enable row level security;
drop policy if exists lead_stage_events_owner on public.lead_stage_events;
create policy lead_stage_events_owner on public.lead_stage_events
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));

create table if not exists public.outreach_drafts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  tone text not null default 'PROFESSIONAL' check (tone in ('PROFESSIONAL','FRIENDLY','DIRECT')),
  channel text not null default 'EMAIL' check (channel in ('EMAIL','MESSAGE','OTHER')),
  subject text not null default '',
  body text not null,
  status text not null default 'DRAFT' check (status in ('DRAFT','APPROVED','ARCHIVED')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists outreach_drafts_business_lead_idx
  on public.outreach_drafts(business_id, lead_id, created_at desc);
alter table public.outreach_drafts enable row level security;
drop policy if exists outreach_drafts_owner on public.outreach_drafts;
create policy outreach_drafts_owner on public.outreach_drafts
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));

-- Conversion now preserves evidence + contact route and records the
-- initial stage event. Existing lead for the opportunity is returned
-- (idempotent), backed by the unique index above.
create or replace function public.convert_opportunity_to_lead(target_opportunity_id uuid)
returns public.leads
language plpgsql security invoker set search_path = public
as $$
declare
  opportunity_row public.opportunities%rowtype;
  lead_row public.leads%rowtype;
  target_status text;
begin
  select * into opportunity_row from public.opportunities where id = target_opportunity_id;
  if opportunity_row.id is null then raise exception 'OPPORTUNITY_NOT_FOUND'; end if;
  if not public.is_business_owner(opportunity_row.business_id) then raise exception 'FORBIDDEN'; end if;

  select * into lead_row from public.leads
   where business_id = opportunity_row.business_id and opportunity_id = opportunity_row.id;
  if lead_row.id is not null then return lead_row; end if;
  if opportunity_row.lead_id is not null then
    select * into lead_row from public.leads where id = opportunity_row.lead_id;
    if lead_row.id is not null then return lead_row; end if;
  end if;
  if opportunity_row.status not in ('QUALIFIED','HOT','BOOKED') then
    raise exception 'OPPORTUNITY_NOT_READY';
  end if;
  target_status := case when opportunity_row.status = 'HOT' then 'HOT' else 'QUALIFIED' end;
  insert into public.leads (business_id, opportunity_id, name, email, phone,
    contact_route, contactability, source, status, score, service, notes, evidence, stage_changed_at)
  values (opportunity_row.business_id, opportunity_row.id,
    coalesce(nullif(opportunity_row.name,''),'Unidentified lead'),
    opportunity_row.email, opportunity_row.phone,
    coalesce(opportunity_row.email, opportunity_row.phone, opportunity_row.source_url),
    opportunity_row.contactability,
    coalesce(opportunity_row.source_reference, opportunity_row.source_url),
    target_status, opportunity_row.score, opportunity_row.service_intent,
    opportunity_row.summary, coalesce(opportunity_row.evidence,'[]'::jsonb), now())
  returning * into lead_row;
  insert into public.lead_stage_events (business_id, lead_id, from_stage, to_stage)
  values (lead_row.business_id, lead_row.id, null, target_status);
  update public.opportunities set lead_id = lead_row.id, status = 'CONVERTED', updated_at = now()
   where id = opportunity_row.id;
  return lead_row;
end;
$$;
