import { createSupabaseServerClient } from "@/lib/supabase/server";

const QUALIFIED_STATUSES = new Set(["QUALIFIED", "HOT", "BOOKED", "CONVERTED"]);

type SourceRow = { id: string; name: string; source_key: string; status: string; enabled: boolean; last_success_at: string | null };
type RunRow = { source_id: string; status: string; discovered_count: number; created_count: number; rejected_count: number; requested_at: string };
type OpportunityRow = { id: string; source: { id?: string } | null; status: string };
type RevenueRow = { opportunity_id: string | null; type: string; amount: number; currency: string };

export type SourcePerformance = {
  sourceId: string;
  sourceKey: string;
  sourceName: string;
  enabled: boolean;
  status: string;
  lastSuccessAt?: string;
  runCount: number;
  discovered: number;
  accepted: number;
  rejected: number;
  acceptanceRate: number;
  opportunities: number;
  qualified: number;
  converted: number;
  grossRevenue: number;
  refunds: number;
  netRevenue: number;
  revenuePerAccepted: number;
  currency: string;
};

export async function listSourcePerformance(businessId: string): Promise<SourcePerformance[]> {
  const supabase = await createSupabaseServerClient();
  const [{ data: sources, error: sourceError }, { data: runs, error: runError }, { data: opportunities, error: opportunityError }, { data: revenueEvents, error: revenueError }] = await Promise.all([
    supabase.from("discovery_sources").select("id,name,source_key,status,enabled,last_success_at").eq("business_id", businessId),
    supabase.from("discovery_runs").select("source_id,status,discovered_count,created_count,rejected_count,requested_at").eq("business_id", businessId),
    supabase.from("opportunities").select("id,source,status").eq("business_id", businessId),
    supabase.from("revenue_events").select("opportunity_id,type,amount,currency").eq("business_id", businessId).not("opportunity_id", "is", null),
  ]);
  if (sourceError) throw sourceError;
  if (runError) throw runError;
  if (opportunityError) throw opportunityError;
  if (revenueError) throw revenueError;

  const sourceRows = (sources ?? []) as SourceRow[];
  const runRows = (runs ?? []) as RunRow[];
  const opportunityRows = (opportunities ?? []) as OpportunityRow[];
  const revenueRows = (revenueEvents ?? []) as RevenueRow[];
  const opportunitySource = new Map(opportunityRows.map((item) => [item.id, item.source?.id ?? ""]));
  const revenueBySource = new Map<string, { gross: number; refunds: number; currency: string }>();

  for (const event of revenueRows) {
    const sourceId = event.opportunity_id ? opportunitySource.get(event.opportunity_id) : "";
    if (!sourceId) continue;
    const current = revenueBySource.get(sourceId) ?? { gross: 0, refunds: 0, currency: event.currency || "INR" };
    if (event.type === "REVENUE_REALIZED") current.gross += Number(event.amount ?? 0);
    if (event.type === "REFUND") current.refunds += Number(event.amount ?? 0);
    revenueBySource.set(sourceId, current);
  }

  return sourceRows.map((source) => {
    const sourceRuns = runRows.filter((run) => run.source_id === source.id);
    const sourceOpportunities = opportunityRows.filter((item) => item.source?.id === source.id);
    const accepted = sourceRuns.reduce((sum, run) => sum + Number(run.created_count ?? 0), 0);
    const discovered = sourceRuns.reduce((sum, run) => sum + Number(run.discovered_count ?? 0), 0);
    const rejected = sourceRuns.reduce((sum, run) => sum + Number(run.rejected_count ?? 0), 0);
    const qualified = sourceOpportunities.filter((item) => QUALIFIED_STATUSES.has(item.status)).length;
    const converted = sourceOpportunities.filter((item) => item.status === "CONVERTED").length;
    const revenue = revenueBySource.get(source.id) ?? { gross: 0, refunds: 0, currency: "INR" };
    const netRevenue = revenue.gross - revenue.refunds;
    return {
      sourceId: source.id,
      sourceKey: source.source_key,
      sourceName: source.name,
      enabled: source.enabled,
      status: source.status,
      lastSuccessAt: source.last_success_at ?? undefined,
      runCount: sourceRuns.length,
      discovered,
      accepted,
      rejected,
      acceptanceRate: discovered ? Number(((accepted / discovered) * 100).toFixed(1)) : 0,
      opportunities: sourceOpportunities.length,
      qualified,
      converted,
      grossRevenue: revenue.gross,
      refunds: revenue.refunds,
      netRevenue,
      revenuePerAccepted: accepted ? Number((netRevenue / accepted).toFixed(2)) : 0,
      currency: revenue.currency,
    };
  }).sort((a, b) => b.netRevenue - a.netRevenue || b.accepted - a.accepted || b.acceptanceRate - a.acceptanceRate);
}
