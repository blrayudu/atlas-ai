create table if not exists public.job_queue (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null,
  status text not null default 'PENDING'
    check (status in ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED')),
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text,
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts > 0),
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  completed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists job_queue_ready_idx
  on public.job_queue(available_at, created_at)
  where status = 'PENDING';

create index if not exists job_queue_business_status_idx
  on public.job_queue(business_id, status, created_at desc);

create unique index if not exists job_queue_business_idempotency_idx
  on public.job_queue(business_id, idempotency_key)
  where idempotency_key is not null;

create or replace function public.set_job_queue_updated_at()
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

drop trigger if exists job_queue_set_updated_at on public.job_queue;
create trigger job_queue_set_updated_at
before update on public.job_queue
for each row execute function public.set_job_queue_updated_at();

alter table public.job_queue enable row level security;

create policy job_queue_owner on public.job_queue
for all using (public.is_business_owner(business_id))
with check (public.is_business_owner(business_id));

create or replace function public.claim_job_queue_jobs(p_limit integer default 10)
returns setof public.job_queue
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with candidates as (
    select id
    from public.job_queue
    where status = 'PENDING'
      and available_at <= now()
      and attempts < max_attempts
    order by available_at, created_at
    for update skip locked
    limit greatest(1, least(p_limit, 100))
  )
  update public.job_queue q
  set status = 'RUNNING',
      attempts = q.attempts + 1,
      locked_at = now(),
      updated_at = now()
  from candidates
  where q.id = candidates.id
  returning q.*;
end;
$$;

revoke all on function public.claim_job_queue_jobs(integer) from public, anon, authenticated;
grant execute on function public.claim_job_queue_jobs(integer) to service_role;
