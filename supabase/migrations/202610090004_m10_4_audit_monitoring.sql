create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  action text not null,
  resource_type text,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_business_created_at_idx
  on public.audit_logs (business_id, created_at desc);

create index if not exists audit_logs_event_type_idx
  on public.audit_logs (event_type);

alter table public.audit_logs enable row level security;

create policy "business owners can read audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.businesses b
      where b.id = audit_logs.business_id
        and b.owner_id = auth.uid()
    )
  );

create or replace function public.record_audit_log(
  p_business_id uuid,
  p_actor_user_id uuid,
  p_event_type text,
  p_action text,
  p_resource_type text default null,
  p_resource_id text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.audit_logs (
    business_id,
    actor_user_id,
    event_type,
    action,
    resource_type,
    resource_id,
    metadata
  )
  values (
    p_business_id,
    p_actor_user_id,
    p_event_type,
    p_action,
    p_resource_type,
    p_resource_id,
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.record_audit_log(uuid, uuid, text, text, text, text, jsonb) from public;
grant execute on function public.record_audit_log(uuid, uuid, text, text, text, text, jsonb) to service_role;
