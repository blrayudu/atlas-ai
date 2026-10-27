create index if not exists opportunities_business_source_id_status_idx
  on public.opportunities (business_id, ((source->>'id')), status);

create index if not exists revenue_events_business_opportunity_occurred_idx
  on public.revenue_events (business_id, opportunity_id, occurred_at desc)
  where opportunity_id is not null;

create index if not exists discovery_runs_business_source_requested_idx
  on public.discovery_runs (business_id, source_id, requested_at desc);
