import type { EngineeringTask } from "../tasks/types";
import type { EngineeringRunnerState, EngineeringStageExecutor } from "../runner/types";

export interface EngineeringScheduler {
  nextTask: EngineeringTask | null;
  state: "IDLE" | "RUNNING" | "COMPLETED" | "BLOCKED" | "FAILED";
  reason?: string;
}

export type EngineeringExecutorMap = Partial<
  Record<EngineeringRunnerState["run"]["stage"], EngineeringStageExecutor>
>;

export interface EngineeringSchedulerResult {
  scheduler: EngineeringScheduler;
  run?: EngineeringRunnerState;
}
