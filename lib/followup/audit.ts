import type { FollowUpAction, FollowUpChannel, FollowUpRunStatus } from "./types";

export type FollowUpAuditEvent = {
  id: string;
  businessId: string;
  opportunityId: string;
  policyId: string;
  stepId: string;
  channel: FollowUpChannel;
  action: FollowUpAction;
  status: FollowUpRunStatus;
  occurredAt: string;
  reason?: string;
  metadata?: Record<string, unknown>;
};

const STORAGE_KEY = "atlas-followup-audit";

export function recordFollowUpAudit(event: FollowUpAuditEvent) {
  if (typeof window === "undefined") return event;
  try {
    const existing = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as FollowUpAuditEvent[];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing, event]));
  } catch {
    // Audit persistence is best-effort in the prototype. Production uses the existing audit service.
  }
  return event;
}

export function listFollowUpAudit(businessId: string) {
  if (typeof window === "undefined") return [];
  try {
    return (JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as FollowUpAuditEvent[])
      .filter((event) => event.businessId === businessId);
  } catch {
    return [];
  }
}
