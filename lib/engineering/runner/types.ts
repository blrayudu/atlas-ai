import type { EngineeringTask } from "../tasks/types";

export const ENGINEERING_RUN_STAGES = [
  "INSPECT",
  "PLAN",
  "IMPLEMENT",
  "VALIDATE",
  "REPAIR",
  "PR",
  "GATE",
  "MERGE",
  "VERIFY",
] as const;

export type EngineeringRunStage = (typeof ENGINEERING_RUN_STAGES)[number];

export type EngineeringRunStatus = "RUNNING" | "COMPLETED" | "FAILED" | "BLOCKED";

export interface EngineeringRun {
  id: string;
  taskId: string;
  stage: EngineeringRunStage;
  status: EngineeringRunStatus;
  attempt: number;
  startedAt: string;
  completedAt?: string;
  failureReason?: string;
}

export interface EngineeringRunnerState {
  task: EngineeringTask;
  run: EngineeringRun;
}

export interface EngineeringStageResult {
  status: "COMPLETED" | "FAILED" | "BLOCKED";
  nextStage?: EngineeringRunStage;
  reason?: string;
}

export type EngineeringStageExecutor = (
  state: EngineeringRunnerState,
) => Promise<EngineeringStageResult>;
