alter table public.discovery_sources
  add column if not exists min_interval_seconds integer not null default 3600 check (min_interval_seconds between 60 and 86400),
  add column if not exists daily_run_limit integer not null default 24 check (daily_run_limit between 1 and 1000),
  add column if not exists consecutive_failures integer not null default 0 check (consecutive_failures >= 0),
  add column if not exists last_error text,
  add column if not exists last_success_at timestamptz;

create index if not exists discovery_sources_health_idx
  on public.discovery_sources (business_id, status, consecutive_failures desc, updated_at desc);

create or replace function public.request_discovery_run(p_source_id uuid)
returns public.discovery_runs
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_business_id uuid := public.current_business_id();
  v_source public.discovery_sources%rowtype;
  v_daily_count integer;
  v_run public.discovery_runs%rowtype;
begin
  select * into v_source
  from public.discovery_sources
  where id = p_source_id
    and business_id = v_business_id
  for update;

  if not found then
    raise exception 'Source not found.' using errcode = 'P0002';
  end if;

  if not v_source.enabled or v_source.status <> 'READY' then
    raise exception 'Source is not enabled.' using errcode = 'P0001';
  end if;

  if v_source.last_run_at is not null
     and v_source.last_run_at > now() - make_interval(secs => v_source.min_interval_seconds) then
    raise exception 'Source is cooling down. Try again later.' using errcode = 'P0001';
  end if;

  select count(*) into v_daily_count
  from public.discovery_runs
  where business_id = v_business_id
    and source_id = p_source_id
    and requested_at >= date_trunc('day', now());

  if v_daily_count >= v_source.daily_run_limit then
    raise exception 'Daily discovery run limit reached for this source.' using errcode = 'P0001';
  end if;

  insert into public.discovery_runs (business_id, source_id, status)
  values (v_business_id, p_source_id, 'REQUESTED')
  returning * into v_run;

  update public.discovery_sources
  set last_run_at = v_run.requested_at
  where id = p_source_id
    and business_id = v_business_id;

  return v_run;
end;
$$;

revoke all on function public.request_discovery_run(uuid) from public;
grant execute on function public.request_discovery_run(uuid) to authenticated;
