import type { EngineeringAuditEvent, EngineeringRunRecord, EngineeringRunStore } from "./types";

export type EngineeringLiveStatus = {
  run?: EngineeringRunRecord;
  events: EngineeringAuditEvent[];
};

export async function getEngineeringLiveStatus(
  store: EngineeringRunStore,
  runId?: string,
): Promise<EngineeringLiveStatus> {
  if (!runId) return { events: [] };

  return {
    run: await store.getRun(runId),
    events: await store.listAudit(runId),
  };
}
