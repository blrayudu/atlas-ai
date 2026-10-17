alter table public.leads
  add column if not exists service text,
  add column if not exists preferred_time text,
  add column if not exists notes text not null default '';

create index if not exists leads_business_id_updated_at_idx
  on public.leads(business_id, updated_at desc);

create or replace function public.convert_opportunity_to_lead(target_opportunity_id uuid)
returns public.leads
language plpgsql
security invoker
set search_path = public
as $$
declare
  opportunity_row public.opportunities%rowtype;
  lead_row public.leads%rowtype;
  target_status text;
begin
  select * into opportunity_row
  from public.opportunities
  where id = target_opportunity_id;

  if opportunity_row.id is null then
    raise exception 'OPPORTUNITY_NOT_FOUND';
  end if;

  if not public.is_business_owner(opportunity_row.business_id) then
    raise exception 'FORBIDDEN';
  end if;

  if opportunity_row.lead_id is not null then
    select * into lead_row
    from public.leads
    where id = opportunity_row.lead_id;
    if lead_row.id is not null then
      return lead_row;
    end if;
  end if;

  if opportunity_row.status not in ('QUALIFIED', 'HOT', 'BOOKED') then
    raise exception 'OPPORTUNITY_NOT_READY';
  end if;

  target_status := case when opportunity_row.status = 'HOT' then 'HOT' else 'QUALIFIED' end;

  insert into public.leads (
    business_id,
    name,
    email,
    phone,
    source,
    status,
    score,
    service,
    preferred_time,
    notes
  ) values (
    opportunity_row.business_id,
    coalesce(nullif(opportunity_row.name, ''), 'Unidentified lead'),
    opportunity_row.email,
    opportunity_row.phone,
    coalesce(opportunity_row.source_reference, opportunity_row.source_url, opportunity_row.source::text),
    target_status,
    opportunity_row.score,
    opportunity_row.service_intent,
    null,
    opportunity_row.summary
  ) returning * into lead_row;

  update public.opportunities
  set lead_id = lead_row.id,
      status = 'CONVERTED',
      updated_at = now()
  where id = opportunity_row.id;

  return lead_row;
end;
$$;
