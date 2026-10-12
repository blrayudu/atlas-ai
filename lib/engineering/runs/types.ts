export type EngineeringRunStatus = "RUNNING" | "COMPLETED" | "FAILED" | "BLOCKED";

export type EngineeringAuditEvent = {
  id: string;
  runId: string;
  taskId: string;
  stage: string;
  event: "STARTED" | "COMPLETED" | "FAILED" | "BLOCKED";
  message?: string;
  at: string;
};

export type EngineeringRunRecord = {
  id: string;
  taskId: string;
  attempt: number;
  stage: string;
  status: EngineeringRunStatus;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  failureReason?: string;
};

export type EngineeringRunStore = {
  getRun(runId: string): Promise<EngineeringRunRecord | undefined>;
  saveRun(run: EngineeringRunRecord): Promise<void>;
  appendAudit(event: EngineeringAuditEvent): Promise<void>;
  listAudit(runId: string): Promise<EngineeringAuditEvent[]>;
};