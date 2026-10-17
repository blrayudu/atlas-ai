alter table public.job_queue
  add column if not exists result jsonb;

create index if not exists job_queue_running_lock_idx
  on public.job_queue(locked_at, created_at)
  where status = 'RUNNING';

create or replace function public.recover_stale_job_queue_jobs(p_stale_after_seconds integer default 900)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  recovered integer;
begin
  update public.job_queue
  set status = 'PENDING',
      available_at = now(),
      locked_at = null,
      last_error = coalesce(last_error, 'Worker lease expired before completion.'),
      updated_at = now()
  where status = 'RUNNING'
    and locked_at is not null
    and locked_at < now() - make_interval(secs => greatest(60, least(p_stale_after_seconds, 86400)))
    and attempts < max_attempts;

  get diagnostics recovered = row_count;
  return recovered;
end;
$$;

revoke all on function public.recover_stale_job_queue_jobs(integer) from public, anon, authenticated;
grant execute on function public.recover_stale_job_queue_jobs(integer) to service_role;
