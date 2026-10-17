alter table public.leads
  add column if not exists import_key text;

create unique index if not exists leads_business_import_key_unique
  on public.leads (business_id, import_key)
  where import_key is not null;

create index if not exists leads_business_email_idx
  on public.leads (business_id, lower(email))
  where email is not null;

create index if not exists leads_business_phone_idx
  on public.leads (business_id, phone)
  where phone is not null;
