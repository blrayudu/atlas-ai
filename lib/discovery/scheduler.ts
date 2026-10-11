import { orchestrateDiscovery, type DiscoveryOrchestrationResult } from "./orchestrator";
import { recordDiscoveryAudit } from "./orchestrator-audit";
import type { DiscoverySourceAdapter } from "./adapter";
import {
  completeDiscoveryJob,
  createDiscoveryJob,
  failDiscoveryJob,
  getDiscoveryJobByIdempotencyKey,
  listDiscoveryJobs,
  startDiscoveryJob,
} from "./jobs";
import {
  DEFAULT_DISCOVERY_JOB_RETRY_POLICY,
  getDiscoveryJobRetryDecision,
  isDiscoveryJobRetryDue,
} from "./job-retry";
import { getDiscoverySchedule, saveDiscoverySchedule, type DiscoverySchedule } from "./scheduler-repository";

export type DiscoveryScheduleExecution = {
  schedule: DiscoverySchedule;
  result?: DiscoveryOrchestrationResult;
  skipped: boolean;
  reason?: string;
};

export function isScheduleDue(schedule: DiscoverySchedule, now = new Date()): boolean {
  if (schedule.status !== "ACTIVE") return false;
  if (schedule.nextRunAt && new Date(schedule.nextRunAt).getTime() > now.getTime()) return false;
  if (schedule.maxRunsPerDay !== undefined && schedule.runsToday >= schedule.maxRunsPerDay) return false;
  return true;
}

function nextRun(schedule: DiscoverySchedule, now: Date): string | undefined {
  const next = new Date(now);
  switch (schedule.frequency) {
    case "HOURLY": next.setHours(next.getHours() + 1); break;
    case "DAILY": next.setDate(next.getDate() + 1); break;
    case "WEEKLY": next.setDate(next.getDate() + 7); break;
    case "MANUAL": return undefined;
  }
  return next.toISOString();
}

function idempotencyKey(schedule: DiscoverySchedule, now: Date) {
  return `${schedule.id}:${schedule.nextRunAt ?? now.toISOString()}`;
}

function findRetryableJob(schedule: DiscoverySchedule, now: Date) {
  const key = idempotencyKey(schedule, now);
  const keyedJob = getDiscoveryJobByIdempotencyKey(key);
  if (keyedJob && isDiscoveryJobRetryDue(keyedJob, now, DEFAULT_DISCOVERY_JOB_RETRY_POLICY)) return keyedJob;

  if (schedule.frequency !== "MANUAL") return undefined;

  const latestFailed = listDiscoveryJobs(schedule.businessId)
    .filter((job) => job.scheduleId === schedule.id && job.status === "FAILED")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return latestFailed && isDiscoveryJobRetryDue(latestFailed, now, DEFAULT_DISCOVERY_JOB_RETRY_POLICY)
    ? latestFailed
    : undefined;
}

export async function executeScheduledDiscovery(
  scheduleId: string,
  adapters: DiscoverySourceAdapter[],
  now = new Date(),
): Promise<DiscoveryScheduleExecution> {
  const schedule = getDiscoverySchedule(scheduleId);
  if (!schedule) return { schedule: { id: scheduleId } as DiscoverySchedule, skipped: true, reason: "Schedule not found." };

  const retryJob = findRetryableJob(schedule, now);
  const retrying = Boolean(retryJob);

  if (schedule.status !== "ACTIVE") {
    return { schedule, skipped: true, reason: "Schedule is not active." };
  }

  if (!retrying && !isScheduleDue(schedule, now)) {
    return { schedule, skipped: true, reason: "Schedule is not due or is outside its run limit." };
  }

  const job = retryJob ?? createDiscoveryJob({
    businessId: schedule.businessId,
    scheduleId: schedule.id,
    idempotencyKey: idempotencyKey(schedule, now),
  }, now);

  if (job.status === "COMPLETED" || job.status === "RUNNING" || job.status === "CANCELLED") {
    return { schedule, skipped: true, reason: `Discovery job is already ${job.status.toLowerCase()}.` };
  }

  const runningJob = startDiscoveryJob(job.id, now);
  if (!runningJob) {
    return { schedule, skipped: true, reason: "Discovery job could not be started." };
  }

  try {
    const result = await orchestrateDiscovery({ businessId: schedule.businessId, query: schedule.query, policy: schedule.policy }, adapters);
    completeDiscoveryJob(job.id, now);
    const updated: DiscoverySchedule = {
      ...schedule,
      runsToday: retrying ? schedule.runsToday : schedule.runsToday + 1,
      lastRunAt: now.toISOString(),
      nextRunAt: nextRun(schedule, now),
      lastRunStatus: "COMPLETED",
    };
    saveDiscoverySchedule(updated);
    recordDiscoveryAudit({ businessId: schedule.businessId, action: "SCHEDULE_EXECUTED", detail: `${result.opportunities.length} opportunities retained.` });
    return { schedule: updated, result, skipped: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scheduled discovery failed.";
    const retryDecision = getDiscoveryJobRetryDecision(
      { ...runningJob, status: "FAILED" },
      now,
      DEFAULT_DISCOVERY_JOB_RETRY_POLICY,
    );
    failDiscoveryJob(job.id, message, now, retryDecision.retryAt);
    const updated: DiscoverySchedule = { ...schedule, lastRunAt: now.toISOString(), nextRunAt: nextRun(schedule, now), lastRunStatus: "FAILED" };
    saveDiscoverySchedule(updated);
    recordDiscoveryAudit({
      businessId: schedule.businessId,
      action: "SCHEDULE_FAILED",
      detail: retryDecision.retryable ? `${message} ${retryDecision.reason} Retry at ${retryDecision.retryAt}.` : `${message} ${retryDecision.reason}`,
    });
    return { schedule: updated, skipped: false, reason: "Scheduled discovery failed." };
  }
}
