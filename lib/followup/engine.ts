import { checkFollowUpEligibility, filterAllowedSteps } from "./policy";
import type {
  FollowUpActionRecord,
  FollowUpPolicy,
  FollowUpTarget,
} from "./types";

export const MAX_FOLLOW_UP_STEPS = 10;

function makeId(prefix: string, target: FollowUpTarget, stepId: string) {
  return `${prefix}-${target.businessId}-${target.opportunityId}-${stepId}`;
}

export function planFollowUp(
  target: FollowUpTarget,
  policy: FollowUpPolicy,
  now = new Date(),
): FollowUpActionRecord[] {
  const eligibility = checkFollowUpEligibility(target, policy, now);
  if (!eligibility.eligible) return [];

  const steps = filterAllowedSteps(policy).slice(0, MAX_FOLLOW_UP_STEPS);
  return steps.map((step) => {
    const scheduledAt = new Date(now.getTime() + step.delayMinutes * 60000).toISOString();
    return {
      id: makeId("followup", target, step.id),
      businessId: target.businessId,
      policyId: policy.id,
      opportunityId: target.opportunityId,
      leadId: target.leadId,
      stepId: step.id,
      channel: step.channel,
      action: step.action,
      status: step.action === "STOP" ? "STOPPED" : "PLANNED",
      scheduledAt,
      message: step.messageTemplate,
      reason: step.action === "STOP" ? "Policy stop action." : undefined,
    } satisfies FollowUpActionRecord;
  });
}

export function pauseFollowUp(records: FollowUpActionRecord[], reason = "Paused by policy or operator") {
  return records.map((record) =>
    record.status === "PLANNED" ? { ...record, status: "PAUSED", reason } : record,
  );
}

export function stopFollowUp(records: FollowUpActionRecord[], reason = "Stopped by policy or operator") {
  return records.map((record) =>
    record.status === "PLANNED" || record.status === "PAUSED"
      ? { ...record, status: "STOPPED", reason }
      : record,
  );
}

export function executeFollowUpAction(
  record: FollowUpActionRecord,
  now = new Date(),
): FollowUpActionRecord {
  if (record.status !== "PLANNED") return record;
  if (new Date(record.scheduledAt).getTime() > now.getTime()) return record;
  if (record.action !== "SEND_MESSAGE") {
    return { ...record, status: record.action === "STOP" ? "STOPPED" : "EXECUTED", executedAt: now.toISOString() };
  }
  return { ...record, status: "EXECUTED", executedAt: now.toISOString() };
}
