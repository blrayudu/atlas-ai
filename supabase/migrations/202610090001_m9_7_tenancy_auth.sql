create extension if not exists pgcrypto;

alter table public.businesses
  add column if not exists widget_public_key text not null default encode(gen_random_bytes(18), 'hex'),
  add column if not exists widget_allowed_origins text[] not null default '{}';

create unique index if not exists businesses_widget_public_key_idx
  on public.businesses(widget_public_key);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_business_name text;
begin
  insert into public.users (id, email, name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name;

  new_business_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'business_name', '')), '');

  if new_business_name is not null then
    insert into public.businesses (owner_id, business_name)
    values (new.id, new_business_name);
  end if;

  return new;
end;
$$;

drop function if exists public.get_widget_context(text);
create or replace function public.get_widget_context(widget_key text)
returns table (
  business_id uuid,
  business_name text,
  industry text,
  website text,
  phone text,
  email text,
  timezone text,
  widget_allowed_origins text[],
  receptionist_name text,
  greeting text,
  instructions text,
  qualification_services text[],
  qualification_questions text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select
    b.id,
    b.business_name,
    b.industry,
    b.website,
    b.phone,
    b.email,
    b.timezone,
    b.widget_allowed_origins,
    coalesce(a.name, 'Atlas'),
    coalesce(a.system_prompt, 'Be helpful, concise, and professional. Never invent pricing, availability, medical advice, or policies.'),
    coalesce(a.system_prompt, 'Be helpful, concise, and professional. Never invent pricing, availability, medical advice, or policies.'),
    array[]::text[],
    array[]::text[]
  from public.businesses b
  left join lateral (
    select name, system_prompt
    from public.ai_agents
    where ai_agents.business_id = b.id
      and ai_agents.status = 'active'
    order by created_at asc
    limit 1
  ) a on true
  where b.widget_public_key = widget_key
  limit 1;
$$;

grant execute on function public.get_widget_context(text) to anon, authenticated;
