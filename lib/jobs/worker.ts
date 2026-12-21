import { randomUUID } from "node:crypto";
import { claimProductionDiscoveryJob, claimProductionJobs, markProductionJobFailed, markProductionJobSucceeded, recoverStaleProductionJobs, type ProductionJob } from "@/lib/infrastructure/supabase/job-worker";
import { listProductionRevenueEvents } from "@/lib/infrastructure/supabase/revenue";
import { findProductionDuplicateOpportunity, saveProductionOpportunity } from "@/lib/infrastructure/supabase/opportunities";
import { finishProductionDiscoveryRun, getProductionDiscoveryContext, getProductionDiscoveryRun, startProductionDiscoveryRun } from "@/lib/infrastructure/supabase/discovery-runs";
import { buildRevenueIntelligence } from "@/lib/intelligence";
import { getDiscoveryAdapter } from "@/lib/sources/adapters";
import { normalizeDiscoveredOpportunity } from "@/lib/sources/normalize-opportunity.mjs";
import { resolveDiscoveryKeywords } from "@/lib/profiles/discovery-keywords.mjs";
import { createSourceFetchCache, getProfileForDiscovery } from "@/lib/infrastructure/supabase/discovery-support";

export type JobHandlerResult = Record<string, unknown>;
type JobHandler = (job: ProductionJob) => Promise<JobHandlerResult>;
function requireObjectPayload(job: ProductionJob): Record<string, unknown> { if (!job.payload || typeof job.payload !== "object" || Array.isArray(job.payload)) throw new Error("Job payload must be an object."); return job.payload; }

function passesQualityGate(source: { minOpportunityScore: number; requireIdentity: boolean; requireEvidence: boolean }, item: { name?: string; email?: string; phone?: string; score: number; evidence: unknown[] }) {
  if (item.score < source.minOpportunityScore) return false;
  if (source.requireIdentity && !item.name?.trim()) return false;
  if (source.requireIdentity && !item.email?.trim() && !item.phone?.trim()) return false;
  if (source.requireEvidence && item.evidence.length === 0) return false;
  return true;
}

async function executeDiscoveryRun(job: ProductionJob): Promise<JobHandlerResult> {
  const payload = requireObjectPayload(job);
  const runId = typeof payload.runId === "string" ? payload.runId : "";
  const sourceId = typeof payload.sourceId === "string" ? payload.sourceId : "";
  if (!runId || !sourceId) throw new Error("Discovery run payload requires runId and sourceId.");
  const existingRun = await getProductionDiscoveryRun(runId, job.business_id);
  if (!existingRun) throw new Error("Discovery run not found.");
  if (existingRun.status !== "REQUESTED") { if (existingRun.status === "RUNNING") throw new Error("Discovery run is already running."); return { outcome: existingRun.status, runId: existingRun.id, createdCount: existingRun.createdCount }; }
  const context = await getProductionDiscoveryContext(sourceId, job.business_id);
  if (!context) throw new Error("Discovery source not found.");
  const startedRun = await startProductionDiscoveryRun(runId, job.business_id);
  if (!startedRun) throw new Error("Discovery run could not be claimed.");
  const adapter = getDiscoveryAdapter(context.source);
  if (!adapter) {
    await finishProductionDiscoveryRun(runId, job.business_id, { status: "DEFERRED", discoveredCount: 0, createdCount: 0, rejectedCount: 0, error: `Source kind/provider ${context.source.kind}/${String(context.source.config.provider ?? "unspecified")} has no approved execution adapter.` });
    return { outcome: "DEFERRED", runId, sourceKind: context.source.kind, autonomousExecution: false };
  }
  // Profile-seeded keywords: explicit source keywords win; otherwise seed
  // from the customer profile's offerings/industries so a freelancer does
  // not hand-write keywords per source. Profile load failure must not fail
  // the run — it proceeds unfiltered and reports keywordOrigin "none".
  let keywordOrigin: string = "none";
  let keywords: string[] = [];
  try {
    const profile = await getProfileForDiscovery(job.business_id).catch(() => null);
    const resolved = resolveDiscoveryKeywords({
      configKeywords: context.source.config.keywords,
      profile,
      useProfileKeywords: context.source.config.useProfileKeywords !== false,
    });
    keywords = resolved.keywords;
    keywordOrigin = resolved.origin;
  } catch {
    keywords = Array.isArray(context.source.config.keywords) ? context.source.config.keywords as string[] : [];
    keywordOrigin = keywords.length ? "override" : "none";
  }
  try {
    const discovered = await adapter.discover(context.source, { keywords, sharedCache: createSourceFetchCache() });
    let createdCount = 0;
    let rejectedCount = 0;
    const discoveredAt = new Date().toISOString();
    for (const discoveredItem of discovered) {
      const item = normalizeDiscoveredOpportunity(discoveredItem, context.source);
      if (!passesQualityGate(context.source, item)) { rejectedCount += 1; continue; }
      const duplicateKey = item.email?.trim().toLowerCase() || item.phone?.replace(/\D/g, "") || `${context.source.sourceKey}:${item.sourceReference}`;
      const duplicate = await findProductionDuplicateOpportunity(duplicateKey, job.business_id);
      if (duplicate) { rejectedCount += 1; continue; }
      await saveProductionOpportunity({ id: randomUUID(), businessId: job.business_id, status: "DISCOVERED", source: { id: context.source.id, type: "OTHER", name: context.source.name, externalId: item.sourceReference }, sourceReference: item.sourceReference, discoveredAt, updatedAt: discoveredAt, name: item.name, email: item.email, phone: item.phone, location: item.location, serviceIntent: item.serviceIntent, summary: item.summary, signals: item.signals, evidence: item.evidence, score: item.score, scoreExplanation: item.scoreExplanation, duplicateKey, contactability: item.contactability });
      createdCount += 1;
    }
    await finishProductionDiscoveryRun(runId, job.business_id, { status: "SUCCEEDED", discoveredCount: discovered.length, createdCount, rejectedCount });
    return { outcome: "SUCCEEDED", runId, sourceKind: context.source.kind, discoveredCount: discovered.length, createdCount, rejectedCount, keywordOrigin, keywords, autonomousExecution: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Discovery execution failed.";
    await finishProductionDiscoveryRun(runId, job.business_id, { status: "FAILED", discoveredCount: 0, createdCount: 0, rejectedCount: 0, error: message });
    throw error;
  }
}

const handlers: Record<string, JobHandler> = {
  async DISCOVERY_RUN(job) { return executeDiscoveryRun(job); },
  async INTELLIGENCE_REFRESH(job) { requireObjectPayload(job); const events = await listProductionRevenueEvents(job.business_id); const snapshot = buildRevenueIntelligence(job.business_id, events); return { outcome: "COMPUTED", opportunities: snapshot.funnel.opportunities, appointments: snapshot.funnel.appointments, customers: snapshot.funnel.customers, recommendationCount: snapshot.recommendations.length }; },
  async FOLLOW_UP_EXECUTION(job) { requireObjectPayload(job); throw new Error("Follow-up execution is not enabled in RE-71; no outbound action was attempted."); },
};

export type WorkerRunSummary = { recovered: number; claimed: number; succeeded: number; retried: number; failed: number };
export async function runProductionJobWorker(limit = 10): Promise<WorkerRunSummary> {
  const recovered = await recoverStaleProductionJobs(); const jobs = await claimProductionJobs(limit); let succeeded = 0; let retried = 0; let failed = 0;
  for (const job of jobs) {
    const handler = handlers[job.kind];
    if (!handler) { await markProductionJobFailed(job.id, `Unsupported job kind: ${job.kind}`, false); failed += 1; continue; }
    try { await markProductionJobSucceeded(job.id, await handler(job)); succeeded += 1; }
    catch (error) { const message = error instanceof Error ? error.message : "Unknown job execution failure."; const retry = job.attempts < job.max_attempts; await markProductionJobFailed(job.id, message, retry); if (retry) retried += 1; else failed += 1; }
  }
  return { recovered, claimed: jobs.length, succeeded, retried, failed };
}


/**
 * Execute exactly one authenticated business's discovery job.
 * This keeps a user-triggered prototype run from claiming another tenant's jobs.
 */
export async function runProductionDiscoveryJob(jobId: string, businessId: string): Promise<JobHandlerResult> {
  const job = await claimProductionDiscoveryJob(jobId, businessId);
  if (!job) throw new Error("Discovery job is unavailable or is already being processed.");

  try {
    const result = await executeDiscoveryRun(job);
    await markProductionJobSucceeded(job.id, result);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Discovery execution failed.";
    await markProductionJobFailed(job.id, message, false);
    throw error;
  }
}
