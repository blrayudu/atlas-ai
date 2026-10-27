import { createSupabaseServiceClient } from "@/lib/supabase/service";
import type { DiscoveryRun, DiscoverySource } from "@/lib/sources/types";

const SOURCE_COLUMNS = "id,business_id,source_key,name,kind,description,enabled,status,config,min_interval_seconds,daily_run_limit,min_opportunity_score,require_identity,require_evidence,consecutive_failures,last_error,last_success_at,last_run_at,created_at,updated_at";
const RUN_COLUMNS = "id,business_id,source_id,status,requested_at,started_at,completed_at,discovered_count,created_count,rejected_count,error";
type SourceRow = Record<string, unknown>;
type RunRow = Record<string, unknown>;

function toSource(row: SourceRow): DiscoverySource {
  return { id: String(row.id), businessId: String(row.business_id), sourceKey: String(row.source_key), name: String(row.name), kind: row.kind as DiscoverySource["kind"], description: String(row.description ?? ""), enabled: Boolean(row.enabled), status: row.status as DiscoverySource["status"], config: (row.config ?? {}) as Record<string, unknown>, minIntervalSeconds: Number(row.min_interval_seconds ?? 3600), dailyRunLimit: Number(row.daily_run_limit ?? 24), minOpportunityScore: Number(row.min_opportunity_score ?? 40), requireIdentity: row.require_identity !== false, requireEvidence: row.require_evidence !== false, consecutiveFailures: Number(row.consecutive_failures ?? 0), lastError: row.last_error ? String(row.last_error) : undefined, lastSuccessAt: row.last_success_at ? String(row.last_success_at) : undefined, lastRunAt: row.last_run_at ? String(row.last_run_at) : undefined, createdAt: String(row.created_at), updatedAt: String(row.updated_at) };
}
function toRun(row: RunRow): DiscoveryRun {
  return { id: String(row.id), businessId: String(row.business_id), sourceId: String(row.source_id), status: row.status as DiscoveryRun["status"], requestedAt: String(row.requested_at), startedAt: row.started_at ? String(row.started_at) : undefined, completedAt: row.completed_at ? String(row.completed_at) : undefined, discoveredCount: Number(row.discovered_count ?? 0), createdCount: Number(row.created_count ?? 0), rejectedCount: Number(row.rejected_count ?? 0), error: row.error ? String(row.error) : undefined };
}

export async function getProductionDiscoveryContext(sourceId: string, businessId: string) {
  const supabase = createSupabaseServiceClient();
  const { data: source, error: sourceError } = await supabase.from("discovery_sources").select(SOURCE_COLUMNS).eq("id", sourceId).eq("business_id", businessId).maybeSingle();
  if (sourceError) throw sourceError;
  if (!source) return null;
  const { data: runs, error: runError } = await supabase.from("discovery_runs").select(RUN_COLUMNS).eq("business_id", businessId).eq("source_id", sourceId).order("requested_at", { ascending: false }).limit(10);
  if (runError) throw runError;
  return { source: toSource(source as SourceRow), runs: (runs as RunRow[]).map(toRun) };
}

export async function getProductionDiscoveryRun(runId: string, businessId: string) {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.from("discovery_runs").select(RUN_COLUMNS).eq("id", runId).eq("business_id", businessId).maybeSingle();
  if (error) throw error;
  return data ? toRun(data as RunRow) : null;
}

export async function startProductionDiscoveryRun(runId: string, businessId: string) {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.from("discovery_runs").update({ status: "RUNNING", started_at: new Date().toISOString(), error: null }).eq("id", runId).eq("business_id", businessId).eq("status", "REQUESTED").select(RUN_COLUMNS).maybeSingle();
  if (error) throw error;
  return data ? toRun(data as RunRow) : null;
}

export async function finishProductionDiscoveryRun(runId: string, businessId: string, result: { status: "SUCCEEDED" | "FAILED" | "DEFERRED"; discoveredCount: number; createdCount: number; rejectedCount: number; error?: string }) {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.from("discovery_runs").update({ status: result.status, completed_at: new Date().toISOString(), discovered_count: result.discoveredCount, created_count: result.createdCount, rejected_count: result.rejectedCount, error: result.error ?? null }).eq("id", runId).eq("business_id", businessId).select(RUN_COLUMNS).single();
  if (error) throw error;
  if (result.status === "SUCCEEDED") await supabase.from("discovery_sources").update({ consecutive_failures: 0, last_error: null, last_success_at: new Date().toISOString() }).eq("id", String(data.source_id)).eq("business_id", businessId);
  else if (result.status === "FAILED") {
    const { data: source } = await supabase.from("discovery_sources").select("consecutive_failures").eq("id", String(data.source_id)).eq("business_id", businessId).maybeSingle();
    const failures = Number(source?.consecutive_failures ?? 0) + 1;
    const patch: Record<string, unknown> = { consecutive_failures: failures, last_error: result.error ?? "Discovery run failed." };
    if (failures >= 5) patch.status = "ERROR";
    await supabase.from("discovery_sources").update(patch).eq("id", String(data.source_id)).eq("business_id", businessId);
  }
  return toRun(data as RunRow);
}
