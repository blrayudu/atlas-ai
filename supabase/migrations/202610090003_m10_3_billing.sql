alter table public.subscriptions
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists current_period_end timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false;

create unique index if not exists subscriptions_stripe_customer_id_unique_idx
  on public.subscriptions(stripe_customer_id)
  where stripe_customer_id is not null;

create unique index if not exists subscriptions_stripe_subscription_id_unique_idx
  on public.subscriptions(stripe_subscription_id)
  where stripe_subscription_id is not null;

create or replace function public.apply_subscription_state(
  target_business_id uuid,
  target_plan text,
  target_status text,
  target_stripe_customer_id text default null,
  target_stripe_subscription_id text default null,
  target_current_period_end timestamptz default null,
  target_cancel_at_period_end boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if target_plan not in ('free', 'pro', 'business') then
    raise exception 'Unsupported plan';
  end if;

  update public.subscriptions
  set
    plan = target_plan,
    status = target_status,
    stripe_customer_id = coalesce(target_stripe_customer_id, stripe_customer_id),
    stripe_subscription_id = coalesce(target_stripe_subscription_id, stripe_subscription_id),
    current_period_end = target_current_period_end,
    cancel_at_period_end = target_cancel_at_period_end
  where business_id = target_business_id;

  if not found then
    insert into public.subscriptions (
      business_id,
      plan,
      status,
      billing_cycle,
      stripe_customer_id,
      stripe_subscription_id,
      current_period_end,
      cancel_at_period_end
    )
    values (
      target_business_id,
      target_plan,
      target_status,
      'monthly',
      target_stripe_customer_id,
      target_stripe_subscription_id,
      target_current_period_end,
      target_cancel_at_period_end
    );
  end if;
end;
$$;

revoke all on function public.apply_subscription_state(uuid, text, text, text, text, timestamptz, boolean) from public;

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
  subscription_status text;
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

  select coalesce(s.plan, 'free'), coalesce(s.status, 'active')
    into active_plan, subscription_status
  from public.subscriptions s
  where s.business_id = target_business_id;

  active_plan := coalesce(active_plan, 'free');
  subscription_status := coalesce(subscription_status, 'active');

  if subscription_status not in ('active', 'trialing', 'past_due') then
    active_plan := 'free';
  end if;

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
      'metric', usage_metric,
      'plan', active_plan,
      'status', subscription_status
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
    'metric', usage_metric,
    'plan', active_plan,
    'status', subscription_status
  );
end;
$$;

grant execute on function public.consume_usage(uuid, text, integer) to authenticated;
