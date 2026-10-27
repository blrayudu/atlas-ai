alter table public.discovery_sources
  add column if not exists min_opportunity_score integer not null default 40 check (min_opportunity_score between 0 and 100),
  add column if not exists require_identity boolean not null default true,
  add column if not exists require_evidence boolean not null default true;

alter table public.discovery_runs
  add column if not exists rejected_count integer not null default 0 check (rejected_count >= 0);

create index if not exists discovery_sources_quality_idx
  on public.discovery_sources (business_id, min_opportunity_score, require_identity, require_evidence);
