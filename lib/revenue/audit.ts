export type RevenueAuditEvent = {
  id: string;
  businessId: string;
  action: "REVENUE_EVENT_RECORDED" | "ATTRIBUTION_CALCULATED" | "REVENUE_ADJUSTED";
  revenueEventId?: string;
  attributionRecordIds?: string[];
  occurredAt: string;
  reason?: string;
  metadata?: Record<string, unknown>;
};

const AUDIT_KEY = "atlas-revenue-audit";

function read(): RevenueAuditEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(AUDIT_KEY);
    return value ? (JSON.parse(value) as RevenueAuditEvent[]) : [];
  } catch {
    return [];
  }
}

export function recordRevenueAudit(event: RevenueAuditEvent): RevenueAuditEvent {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(AUDIT_KEY, JSON.stringify([...read(), event]));
  }
  return event;
}

export function listRevenueAudit(businessId: string): RevenueAuditEvent[] {
  return read().filter((event) => event.businessId === businessId);
}