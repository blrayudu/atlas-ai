export type DiscoveryOrchestratorAuditAction =
  | "SOURCE_SKIPPED"
  | "SOURCE_RUN_COMPLETED"
  | "ORCHESTRATION_COMPLETED"
  | "SCHEDULE_EXECUTED"
  | "SCHEDULE_FAILED";

export type DiscoveryOrchestratorAuditEvent = {
  id: string;
  businessId: string;
  sourceId?: string;
  action: DiscoveryOrchestratorAuditAction;
  detail: string;
  createdAt: string;
};

const KEY = "atlas-discovery-orchestrator-audit";

function readEvents(): DiscoveryOrchestratorAuditEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(KEY);
    return value ? (JSON.parse(value) as DiscoveryOrchestratorAuditEvent[]) : [];
  } catch {
    return [];
  }
}

export function recordDiscoveryAudit(
  input: Omit<DiscoveryOrchestratorAuditEvent, "id" | "createdAt">,
): DiscoveryOrchestratorAuditEvent {
  const event: DiscoveryOrchestratorAuditEvent = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY, JSON.stringify([...readEvents(), event]));
  }

  return event;
}

export function listDiscoveryAudit(businessId: string): DiscoveryOrchestratorAuditEvent[] {
  return readEvents().filter((event) => event.businessId === businessId);
}
