import { randomUUID } from "node:crypto";
import {
  claimProductionJobs,
  markProductionJobFailed,
  markProductionJobSucceeded,
  recoverStaleProductionJobs,
  type ProductionJob,
} from "@/lib/infrastructure/supabase/job-worker";
import { listProductionRevenueEvents } from "@/lib/infrastructure/supabase/revenue";
import { findProductionDuplicateOpportunity, saveProductionOpportunity } from "@/lib/infrastructure/supabase/opportunities";
import {
  finishProductionDiscoveryRun,
  getProductionDiscoveryContext,
  getProductionDiscoveryRun,
  startProductionDiscoveryRun,
} from "@/lib/infrastructure/supabase/discovery-runs";
import { buildRevenueIntelligence } from "@/lib/intelligence";
import { getDiscoveryAdapter } from "@/lib/sources/adapters";

export type JobHandlerResult = Record<string, unknown>;
type JobHandler = (job: ProductionJob) => Promise<JobHandlerResult>;

function requireObjectPayload(job: ProductionJob): Record<string, unknown> {
  if (!job.payload || typeof job.payload !== "object" || Array.isArray(job.payload)) {
    throw new Error("Job payload must be an object.");
  }
  return job.payload;
}

async function executeDiscoveryRun(job: ProductionJob): Promise<JobHandlerResult> {
  const payload = requireObjectPayload(job);
  const runId = typeof payload.runId === "string" ? payload.runId : "";
  const sourceId = typeof payload.sourceId === "string" ? payload.sourceId : "";
  if (!runId || !sourceId) throw new Error("Discovery run payload requires runId and sourceId.");

  const existingRun = await getProductionDiscoveryRun(runId, job.business_id);
  if (!existingRun) throw new Error("Discovery run not found.");
  if (existingRun.status !== "REQUESTED") {
    if (existingRun.status === "RUNNING") throw new Error("Discovery run is already running.");
    return { outcome: existingRun.status, runId: existingRun.id, createdCount: existingRun.createdCount };
  }

  const context = await getProductionDiscoveryContext(sourceId, job.business_id);
  if (!context) throw new Error("Discovery source not found.");
  const startedRun = await startProductionDiscoveryRun(runId, job.business_id);
  if (!startedRun) throw new Error("Discovery run could not be claimed.");

  const adapter = getDiscoveryAdapter(context.source.kind);
  if (!adapter) {
    await finishProductionDiscoveryRun(runId, job.business_id, {
      status: "DEFERRED",
      discoveredCount: 0,
      createdCount: 0,
      error: `Source kind ${context.source.kind} has no approved execution adapter.`,
    });
    return {
      outcome: "DEFERRED",
      runId,
      sourceKind: context.source.kind,
      autonomousExecution: false,
    };
  }

  try {
    const discovered = await adapter.discover(context.source);
    let createdCount = 0;
    const discoveredAt = new Date().toISOString();

    for (const item of discovered) {
      const duplicateKey = item.email?.trim().toLowerCase() || item.phone?.replace(/\D/g, "") || `${context.source.sourceKey}:${item.sourceReference}`;
      const duplicate = await findProductionDuplicateOpportunity(duplicateKey, job.business_id);
      if (duplicate) continue;

      await saveProductionOpportunity({
        id: randomUUID(),
        businessId: job.business_id,
        status: "DISCOVERED",
        source: { id: context.source.id, type: "OTHER", name: context.source.name, externalId: item.sourceReference },
        sourceReference: item.sourceReference,
        discoveredAt,
        updatedAt: discoveredAt,
        name: item.name,
        email: item.email,
        phone: item.phone,
        location: item.location,
        serviceIntent: item.serviceIntent,
        summary: item.summary,
        signals: item.signals,
        evidence: item.evidence,
        score: item.score,
        scoreExplanation: item.scoreExplanation,
        duplicateKey,
        contactability: item.contactability,
      });
      createdCount += 1;
    }

    await finishProductionDiscoveryRun(runId, job.business_id, {
      status: "SUCCEEDED",
      discoveredCount: discovered.length,
      createdCount,
    });

    return {
      outcome: "SUCCEEDED",
      runId,
      sourceKind: context.source.kind,
      discoveredCount: discovered.length,
      createdCount,
      autonomousExecution: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Discovery execution failed.";
    await finishProductionDiscoveryRun(runId, job.business_id, {
      status: "FAILED",
      discoveredCount: 0,
      createdCount: 0,
      error: message,
    });
    throw error;
  }
}

const handlers: Record<string, JobHandler> = {
  async DISCOVERY_RUN(job) {
    return executeDiscoveryRun(job);
  },

  async INTELLIGENCE_REFRESH(job) {
    requireObjectPayload(job);
    const events = await listProductionRevenueEvents(job.business_id);
    const snapshot = buildRevenueIntelligence(job.business_id, events);

    return {
      outcome: "COMPUTED",
      opportunities: snapshot.funnel.opportunities,
      appointments: snapshot.funnel.appointments,
      customers: snapshot.funnel.customers,
      recommendationCount: snapshot.recommendations.length,
    };
  },

  async FOLLOW_UP_EXECUTION(job) {
    requireObjectPayload(job);
    throw new Error("Follow-up execution is not enabled in RE-71; no outbound action was attempted.");
  },
};

export type WorkerRunSummary = {
  recovered: number;
  claimed: number;
  succeeded: number;
  retried: number;
  failed: number;
};

export async function runProductionJobWorker(limit = 10): Promise<WorkerRunSummary> {
  const recovered = await recoverStaleProductionJobs();
  const jobs = await claimProductionJobs(limit);
  let succeeded = 0;
  let retried = 0;
  let failed = 0;

  for (const job of jobs) {
    const handler = handlers[job.kind];

    if (!handler) {
      await markProductionJobFailed(job.id, `Unsupported job kind: ${job.kind}`, false);
      failed += 1;
      continue;
    }

    try {
      const result = await handler(job);
      await markProductionJobSucceeded(job.id, result);
      succeeded += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown job execution failure.";
      const retry = job.attempts < job.max_attempts;
      await markProductionJobFailed(job.id, message, retry);
      if (retry) retried += 1;
      else failed += 1;
    }
  }

  return { recovered, claimed: jobs.length, succeeded, retried, failed };
}
