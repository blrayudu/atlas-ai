import {
  claimProductionJobs,
  markProductionJobFailed,
  markProductionJobSucceeded,
  recoverStaleProductionJobs,
  type ProductionJob,
} from "@/lib/infrastructure/supabase/job-worker";
import { listProductionRevenueEvents } from "@/lib/infrastructure/supabase/revenue";
import { buildRevenueIntelligence } from "@/lib/intelligence";

export type JobHandlerResult = Record<string, unknown>;
type JobHandler = (job: ProductionJob) => Promise<JobHandlerResult>;

function requireObjectPayload(job: ProductionJob): Record<string, unknown> {
  if (!job.payload || typeof job.payload !== "object" || Array.isArray(job.payload)) {
    throw new Error("Job payload must be an object.");
  }
  return job.payload;
}

const handlers: Record<string, JobHandler> = {
  async DISCOVERY_RUN(job) {
    const payload = requireObjectPayload(job);
    const source = typeof payload.source === "string" ? payload.source : "unspecified";

    return {
      outcome: "DEFERRED",
      source,
      reason: "Discovery adapters execute only through an approved provider boundary.",
      autonomousExecution: false,
    };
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
