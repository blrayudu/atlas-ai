import type {
  EngineeringAuditEvent,
  EngineeringRunRecord,
  EngineeringRunStore,
} from "./types";

export class InMemoryEngineeringRunStore implements EngineeringRunStore {
  private readonly runs = new Map<string, EngineeringRunRecord>();
  private readonly audit = new Map<string, EngineeringAuditEvent[]>();

  async getRun(runId: string): Promise<EngineeringRunRecord | undefined> {
    return this.runs.get(runId);
  }

  async saveRun(run: EngineeringRunRecord): Promise<void> {
    this.runs.set(run.id, run);
  }

  async appendAudit(event: EngineeringAuditEvent): Promise<void> {
    const events = this.audit.get(event.runId) ?? [];
    events.push(event);
    this.audit.set(event.runId, events);
  }

  async listAudit(runId: string): Promise<EngineeringAuditEvent[]> {
    return [...(this.audit.get(runId) ?? [])];
  }
}

export type EngineeringRunStoreFactory = () => EngineeringRunStore;

export const createEngineeringRunStore = (
  store: EngineeringRunStore,
): EngineeringRunStore => store;

export const defaultEngineeringRunStore = new InMemoryEngineeringRunStore();
