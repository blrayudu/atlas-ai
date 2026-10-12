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

  const run = await store.getRun(runId);
  const events = await store.listAudit(runId);
  return { run, events };
}
