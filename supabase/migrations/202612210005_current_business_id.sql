-- current_business_id() was referenced by 202610180005/202610180006 but never defined,
-- which prevented a fresh database setup from completing.
create or replace function public.current_business_id()
returns uuid
language sql
stable
security invoker
set search_path = public
as $$
  select b.id from public.businesses b
  where b.owner_id = auth.uid()
  order by b.created_at asc
  limit 1;
$$;
