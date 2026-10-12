export const ENGINEERING_TASK_STATUSES = [
  "QUEUED",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "BLOCKED",
  "CANCELLED",
] as const;

export type EngineeringTaskStatus = (typeof ENGINEERING_TASK_STATUSES)[number];

export const ENGINEERING_TASK_APPROVALS = ["APPROVED", "HUMAN_REQUIRED"] as const;

export type EngineeringTaskApproval = (typeof ENGINEERING_TASK_APPROVALS)[number];

export interface EngineeringTask {
  id: string;
  milestone: string;
  title: string;
  scope: string;
  approval: EngineeringTaskApproval;
  priority: number;
  dependencies: string[];
  status: EngineeringTaskStatus;
  attempts: number;
  maxAttempts: number;
}
