create unique index if not exists subscriptions_business_id_unique_idx
  on public.subscriptions(business_id);

create or replace function public.plan_limits(target_plan text)
returns table (
  ai_message_limit integer,
  lead_limit integer,
  appointment_limit integer
)
language sql
immutable
as $$
  select
    case target_plan
      when 'business' then 5000
      when 'pro' then 1000
      else 100
    end,
    case target_plan
      when 'business' then 5000
      when 'pro' then 500
      else 50
    end,
    case target_plan
      when 'business' then 1000
      when 'pro' then 100
      else 10
    end;
$$;

create or replace function public.ensure_business_entitlements()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.subscriptions (business_id, plan, status, billing_cycle)
  values (new.id, 'free', 'active', 'monthly')
  on conflict (business_id) do nothing;

  insert into public.usage (business_id, month)
  values (new.id, date_trunc('month', now())::date)
  on conflict (business_id, month) do nothing;

  return new;
end;
$$;

drop trigger if exists businesses_ensure_entitlements on public.businesses;
create trigger businesses_ensure_entitlements
after insert on public.businesses
for each row execute function public.ensure_business_entitlements();

insert into public.subscriptions (business_id, plan, status, billing_cycle)
select b.id, 'free', 'active', 'monthly'
from public.businesses b
where not exists (
  select 1 from public.subscriptions s where s.business_id = b.id
);

insert into public.usage (business_id, month)
select b.id, date_trunc('month', now())::date
from public.businesses b
where not exists (
  select 1
  from public.usage u
  where u.business_id = b.id
    and u.month = date_trunc('month', now())::date
);

create or replace function public.get_usage_snapshot(target_business_id uuid)
returns table (
  month date,
  plan text,
  status text,
  ai_messages integer,
  leads integer,
  appointments integer,
  ai_message_limit integer,
  lead_limit integer,
  appointment_limit integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  current_month date := date_trunc('month', now())::date;
begin
  if not public.is_business_owner(target_business_id) then
    raise exception 'Not authorized';
  end if;

  insert into public.usage (business_id, month)
  values (target_business_id, current_month)
  on conflict (business_id, month) do nothing;

  return query
  select
    u.month,
    coalesce(s.plan, 'free'),
    coalesce(s.status, 'active'),
    u.ai_messages,
    u.leads,
    u.appointments,
    p.ai_message_limit,
    p.lead_limit,
    p.appointment_limit
  from public.usage u
  left join public.subscriptions s on s.business_id = u.business_id
  cross join lateral public.plan_limits(coalesce(s.plan, 'free')) p
  where u.business_id = target_business_id
    and u.month = current_month;
end;
$$;

grant execute on function public.get_usage_snapshot(uuid) to authenticated;

create or replace function public.consume_usage(
  target_business_id uuid,
  usage_metric text,
  usage_amount integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_month date := date_trunc('month', now())::date;
  current_value integer;
  metric_limit integer;
  new_value integer;
  active_plan text;
begin
  if not public.is_business_owner(target_business_id) then
    raise exception 'Not authorized';
  end if;

  if usage_amount < 1 then
    raise exception 'Usage amount must be positive';
  end if;

  if usage_metric not in ('ai_messages', 'leads', 'appointments') then
    raise exception 'Unsupported usage metric';
  end if;

  insert into public.usage (business_id, month)
  values (target_business_id, current_month)
  on conflict (business_id, month) do nothing;

  select coalesce(s.plan, 'free')
    into active_plan
  from public.subscriptions s
  where s.business_id = target_business_id;

  active_plan := coalesce(active_plan, 'free');

  select
    case usage_metric
      when 'ai_messages' then ai_message_limit
      when 'leads' then lead_limit
      when 'appointments' then appointment_limit
    end
    into metric_limit
  from public.plan_limits(active_plan);

  select case usage_metric
    when 'ai_messages' then ai_messages
    when 'leads' then leads
    when 'appointments' then appointments
  end
  into current_value
  from public.usage
  where business_id = target_business_id
    and month = current_month
  for update;

  if current_value + usage_amount > metric_limit then
    return jsonb_build_object(
      'allowed', false,
      'current', current_value,
      'limit', metric_limit,
      'metric', usage_metric
    );
  end if;

  new_value := current_value + usage_amount;

  update public.usage
  set
    ai_messages = case when usage_metric = 'ai_messages' then new_value else ai_messages end,
    leads = case when usage_metric = 'leads' then new_value else leads end,
    appointments = case when usage_metric = 'appointments' then new_value else appointments end
  where business_id = target_business_id
    and month = current_month;

  return jsonb_build_object(
    'allowed', true,
    'current', new_value,
    'limit', metric_limit,
    'metric', usage_metric
  );
end;
$$;

grant execute on function public.consume_usage(uuid, text, integer) to authenticated;
