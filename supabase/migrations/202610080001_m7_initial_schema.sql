create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  created_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  business_name text not null,
  industry text,
  website text,
  phone text,
  email text,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now()
);

create table if not exists public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  type text not null default 'receptionist',
  system_prompt text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_base (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null,
  content text not null,
  source_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  source text,
  status text not null default 'NEW',
  score integer not null default 0 check (score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  channel text not null default 'website',
  status text not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender text not null,
  message text not null,
  timestamp timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled',
  created_at timestamptz not null default now()
);

create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  trigger text not null,
  action text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.usage (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  month date not null,
  ai_messages integer not null default 0,
  leads integer not null default 0,
  appointments integer not null default 0,
  unique (business_id, month)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan text not null default 'free',
  status text not null default 'active',
  billing_cycle text not null default 'monthly',
  created_at timestamptz not null default now()
);

create index if not exists businesses_owner_id_idx on public.businesses(owner_id);
create index if not exists ai_agents_business_id_idx on public.ai_agents(business_id);
create index if not exists knowledge_base_business_id_idx on public.knowledge_base(business_id);
create index if not exists leads_business_id_idx on public.leads(business_id);
create index if not exists conversations_business_id_idx on public.conversations(business_id);
create index if not exists conversations_lead_id_idx on public.conversations(lead_id);
create index if not exists messages_conversation_id_idx on public.messages(conversation_id);
create index if not exists appointments_business_id_idx on public.appointments(business_id);
create index if not exists appointments_lead_id_idx on public.appointments(lead_id);
create index if not exists automations_business_id_idx on public.automations(business_id);
create index if not exists usage_business_id_idx on public.usage(business_id);
create index if not exists subscriptions_business_id_idx on public.subscriptions(business_id);

create or replace function public.set_updated_at()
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

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

create or replace function public.is_business_owner(target_business_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = target_business_id
      and b.owner_id = auth.uid()
  );
$$;

alter table public.users enable row level security;
alter table public.businesses enable row level security;
alter table public.ai_agents enable row level security;
alter table public.knowledge_base enable row level security;
alter table public.leads enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.appointments enable row level security;
alter table public.automations enable row level security;
alter table public.usage enable row level security;
alter table public.subscriptions enable row level security;

create policy users_select_own on public.users for select using (id = auth.uid());
create policy users_insert_own on public.users for insert with check (id = auth.uid());
create policy users_update_own on public.users for update using (id = auth.uid()) with check (id = auth.uid());

create policy businesses_select_owner on public.businesses for select using (owner_id = auth.uid());
create policy businesses_insert_owner on public.businesses for insert with check (owner_id = auth.uid());
create policy businesses_update_owner on public.businesses for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy businesses_delete_owner on public.businesses for delete using (owner_id = auth.uid());

create policy ai_agents_owner on public.ai_agents for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy knowledge_base_owner on public.knowledge_base for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy leads_owner on public.leads for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy conversations_owner on public.conversations for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy appointments_owner on public.appointments for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy automations_owner on public.automations for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy usage_owner on public.usage for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));
create policy subscriptions_owner on public.subscriptions for all using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

create policy messages_owner on public.messages for all
using (
  exists (
    select 1
    from public.conversations c
    where c.id = messages.conversation_id
      and public.is_business_owner(c.business_id)
  )
)
with check (
  exists (
    select 1
    from public.conversations c
    where c.id = messages.conversation_id
      and public.is_business_owner(c.business_id)
  )
);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();
