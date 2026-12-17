import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DiscoveryRun, DiscoverySource, DiscoveryRunStatus, SourceKind, SourceStatus } from "@/lib/sources/types";

const SOURCE_COLUMNS = "id,business_id,source_key,name,kind,description,enabled,status,config,min_interval_seconds,daily_run_limit,min_opportunity_score,require_identity,require_evidence,consecutive_failures,last_error,last_success_at,last_run_at,created_at,updated_at";
const RUN_COLUMNS = "id,business_id,source_id,status,requested_at,started_at,completed_at,discovered_count,created_count,rejected_count,error";
type SourceRow = Record<string, unknown>;
type RunRow = Record<string, unknown>;

function toSource(row: SourceRow): DiscoverySource {
  return {
    id: String(row.id), businessId: String(row.business_id), sourceKey: String(row.source_key), name: String(row.name), kind: row.kind as SourceKind,
    description: String(row.description ?? ""), enabled: Boolean(row.enabled), status: row.status as SourceStatus,
    config: (row.config ?? {}) as Record<string, unknown>, minIntervalSeconds: Number(row.min_interval_seconds ?? 3600), dailyRunLimit: Number(row.daily_run_limit ?? 24),
    minOpportunityScore: Number(row.min_opportunity_score ?? 40), requireIdentity: row.require_identity !== false, requireEvidence: row.require_evidence !== false,
    consecutiveFailures: Number(row.consecutive_failures ?? 0), lastError: row.last_error ? String(row.last_error) : undefined,
    lastSuccessAt: row.last_success_at ? String(row.last_success_at) : undefined, lastRunAt: row.last_run_at ? String(row.last_run_at) : undefined,
    createdAt: String(row.created_at), updatedAt: String(row.updated_at),
  };
}

function toRun(row: RunRow): DiscoveryRun {
  return { id: String(row.id), businessId: String(row.business_id), sourceId: String(row.source_id), status: row.status as DiscoveryRunStatus, requestedAt: String(row.requested_at), startedAt: row.started_at ? String(row.started_at) : undefined, completedAt: row.completed_at ? String(row.completed_at) : undefined, discoveredCount: Number(row.discovered_count ?? 0), createdCount: Number(row.created_count ?? 0), rejectedCount: Number(row.rejected_count ?? 0), error: row.error ? String(row.error) : undefined };
}

export async function listProductionSources(businessId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_sources").select(SOURCE_COLUMNS).eq("business_id", businessId).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as SourceRow[]).map(toSource);
}

export async function createProductionSource(input: { businessId: string; sourceKey: string; name: string; kind: SourceKind; description?: string; config?: Record<string, unknown> }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_sources").insert({ business_id: input.businessId, source_key: input.sourceKey, name: input.name, kind: input.kind, description: input.description ?? "", enabled: false, status: "READY", config: input.config ?? {}, min_interval_seconds: input.kind === "MOCK" ? 60 : 3600, daily_run_limit: 24, min_opportunity_score: 40, require_identity: input.kind === "PUBLIC_WEB" ? false : true, require_evidence: true }).select(SOURCE_COLUMNS).single();
  if (error) throw error;
  return toSource(data as SourceRow);
}

export async function updateProductionSource(sourceId: string, businessId: string, patch: { enabled?: boolean; status?: SourceStatus; minOpportunityScore?: number; requireIdentity?: boolean; requireEvidence?: boolean }) {
  const supabase = await createSupabaseServerClient();
  const dbPatch: Record<string, unknown> = {};
  if (patch.enabled !== undefined) dbPatch.enabled = patch.enabled;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.minOpportunityScore !== undefined) dbPatch.min_opportunity_score = patch.minOpportunityScore;
  if (patch.requireIdentity !== undefined) dbPatch.require_identity = patch.requireIdentity;
  if (patch.requireEvidence !== undefined) dbPatch.require_evidence = patch.requireEvidence;
  const { data, error } = await supabase.from("discovery_sources").update(dbPatch).eq("id", sourceId).eq("business_id", businessId).select(SOURCE_COLUMNS).maybeSingle();
  if (error) throw error;
  return data ? toSource(data as SourceRow) : null;
}

export async function requestProductionDiscoveryRun(sourceId: string, businessId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("request_discovery_run", { p_source_id: sourceId });
  if (error) { if (error.code === "P0002") return null; throw new Error(error.message); }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || String(row.business_id) !== businessId) return null;
  return toRun(row as RunRow);
}

export async function listProductionDiscoveryRuns(businessId: string, limit = 20) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("discovery_runs").select(RUN_COLUMNS).eq("business_id", businessId).order("requested_at", { ascending: false }).limit(Math.min(Math.max(limit, 1), 50));
  if (error) throw error;
  return (data as RunRow[]).map(toRun);
}
