import { orchestrateDiscovery, type DiscoveryOrchestrationResult } from "./orchestrator";
import { recordDiscoveryAudit } from "./orchestrator-audit";
import type { DiscoverySourceAdapter } from "./adapter";
import {
  completeDiscoveryJob,
  createDiscoveryJob,
  failDiscoveryJob,
  startDiscoveryJob,
} from "./jobs";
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

export async function executeScheduledDiscovery(
  scheduleId: string,
  adapters: DiscoverySourceAdapter[],
  now = new Date(),
): Promise<DiscoveryScheduleExecution> {
  const schedule = getDiscoverySchedule(scheduleId);
  if (!schedule) return { schedule: { id: scheduleId } as DiscoverySchedule, skipped: true, reason: "Schedule not found." };

  if (!isScheduleDue(schedule, now)) {
    return { schedule, skipped: true, reason: "Schedule is not due or is outside its run limit." };
  }

  const job = createDiscoveryJob({
    businessId: schedule.businessId,
    scheduleId: schedule.id,
    idempotencyKey: idempotencyKey(schedule, now),
  }, now);

  if (job.status === "COMPLETED" || job.status === "RUNNING" || job.status === "CANCELLED") {
    return { schedule, skipped: true, reason: `Discovery job is already ${job.status.toLowerCase()}.` };
  }

  startDiscoveryJob(job.id, now);

  try {
    const result = await orchestrateDiscovery({ businessId: schedule.businessId, query: schedule.query, policy: schedule.policy }, adapters);
    completeDiscoveryJob(job.id, now);
    const updated: DiscoverySchedule = {
      ...schedule,
      runsToday: schedule.runsToday + 1,
      lastRunAt: now.toISOString(),
      nextRunAt: nextRun(schedule, now),
      lastRunStatus: "COMPLETED",
    };
    saveDiscoverySchedule(updated);
    recordDiscoveryAudit({ businessId: schedule.businessId, action: "SCHEDULE_EXECUTED", detail: `${result.opportunities.length} opportunities retained.` });
    return { schedule: updated, result, skipped: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scheduled discovery failed.";
    failDiscoveryJob(job.id, message, now);
    const updated: DiscoverySchedule = { ...schedule, lastRunAt: now.toISOString(), nextRunAt: nextRun(schedule, now), lastRunStatus: "FAILED" };
    saveDiscoverySchedule(updated);
    recordDiscoveryAudit({ businessId: schedule.businessId, action: "SCHEDULE_FAILED", detail: message });
    return { schedule: updated, skipped: false, reason: "Scheduled discovery failed." };
  }
}
