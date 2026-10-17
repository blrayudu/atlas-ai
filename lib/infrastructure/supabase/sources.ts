import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DiscoveryRun, DiscoverySource, DiscoveryRunStatus, SourceKind, SourceStatus } from "@/lib/sources/types";

const SOURCE_COLUMNS = "id,business_id,source_key,name,kind,description,enabled,status,config,last_run_at,created_at,updated_at";
const RUN_COLUMNS = "id,business_id,source_id,status,requested_at,started_at,completed_at,discovered_count,created_count,error";

type SourceRow = Record<string, unknown>;
type RunRow = Record<string, unknown>;

function toSource(row: SourceRow): DiscoverySource {
  return {
    id: String(row.id), businessId: String(row.business_id), sourceKey: String(row.source_key),
    name: String(row.name), kind: row.kind as SourceKind, description: String(row.description ?? ""),
    enabled: Boolean(row.enabled), status: row.status as SourceStatus,
    config: (row.config ?? {}) as Record<string, unknown>, lastRunAt: row.last_run_at ? String(row.last_run_at) : undefined,
    createdAt: String(row.created_at), updatedAt: String(row.updated_at),
  };
}

function toRun(row: RunRow): DiscoveryRun {
  return {
    id: String(row.id), businessId: String(row.business_id), sourceId: String(row.source_id),
    status: row.status as DiscoveryRunStatus, requestedAt: String(row.requested_at),
    startedAt: row.started_at ? String(row.started_at) : undefined,
    completedAt: row.completed_at ? String(row.completed_at) : undefined,
    discoveredCount: Number(row.discovered_count ?? 0), createdCount: Number(row.created_count ?? 0),
    error: row.error ? String(row.error) : undefined,
  };
}

export async function listProductionSources(businessId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_sources").select(SOURCE_COLUMNS).eq("business_id", businessId).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as SourceRow[]).map(toSource);
}

export async function createProductionSource(input: {
  businessId: string; sourceKey: string; name: string; kind: SourceKind; description?: string;
}) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_sources").insert({
    business_id: input.businessId, source_key: input.sourceKey, name: input.name,
    kind: input.kind, description: input.description ?? "", enabled: false, status: "READY", config: {},
  }).select(SOURCE_COLUMNS).single();
  if (error) throw error;
  return toSource(data as SourceRow);
}

export async function updateProductionSource(sourceId: string, businessId: string, patch: { enabled?: boolean; status?: SourceStatus }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_sources").update(patch).eq("id", sourceId).eq("business_id", businessId).select(SOURCE_COLUMNS).maybeSingle();
  if (error) throw error;
  return data ? toSource(data as SourceRow) : null;
}

export async function requestProductionDiscoveryRun(sourceId: string, businessId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: source, error: sourceError } = await supabase.from("discovery_sources").select("id,enabled,status").eq("id", sourceId).eq("business_id", businessId).maybeSingle();
  if (sourceError) throw sourceError;
  if (!source) return null;
  if (!source.enabled || source.status !== "READY") throw new Error("Source is not enabled.");

  const { data, error } = await supabase.from("discovery_runs").insert({ business_id: businessId, source_id: sourceId, status: "REQUESTED" }).select(RUN_COLUMNS).single();
  if (error) throw error;

  await supabase.from("discovery_sources").update({ last_run_at: new Date().toISOString() }).eq("id", sourceId).eq("business_id", businessId);
  return toRun(data as RunRow);
}

export async function listProductionDiscoveryRuns(businessId: string, limit = 20) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_runs").select(RUN_COLUMNS).eq("business_id", businessId).order("requested_at", { ascending: false }).limit(Math.min(Math.max(limit, 1), 50));
  if (error) throw error;
  return (data as RunRow[]).map(toRun);
}
