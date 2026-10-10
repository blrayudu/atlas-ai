export type OptimizationAuditEvent = {
  id: string;
  businessId: string;
  experimentId: string;
  action: "EXPERIMENT_CREATED" | "ASSIGNMENT_CREATED" | "ANALYSIS_GENERATED" | "RECOMMENDATION_REVIEWED" | "RECOMMENDATION_APPROVED" | "RECOMMENDATION_REJECTED";
  occurredAt: string;
  reason?: string;
};

const KEY = "atlas-optimization-audit";

function read(): OptimizationAuditEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(KEY);
    return value ? (JSON.parse(value) as OptimizationAuditEvent[]) : [];
  } catch {
    return [];
  }
}

export function recordOptimizationAudit(event: OptimizationAuditEvent) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify([...read(), event]));
  return event;
}

export function listOptimizationAudit(businessId: string) {
  return read().filter((event) => event.businessId === businessId);
}