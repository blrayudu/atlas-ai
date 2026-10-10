export type IntelligenceAuditEvent = {
  id: string;
  businessId: string;
  action: "SNAPSHOT_GENERATED" | "RECOMMENDATION_REVIEWED" | "RECOMMENDATION_APPLIED";
  recommendationId?: string;
  occurredAt: string;
  reason?: string;
};

const KEY = "atlas-intelligence-audit";

function read(): IntelligenceAuditEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(KEY);
    return value ? (JSON.parse(value) as IntelligenceAuditEvent[]) : [];
  } catch {
    return [];
  }
}

export function recordIntelligenceAudit(event: IntelligenceAuditEvent) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify([...read(), event]));
  return event;
}

export function listIntelligenceAudit(businessId: string) {
  return read().filter((event) => event.businessId === businessId);
}
