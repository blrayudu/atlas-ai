import type { EngineeringTask } from "../tasks/types";
import {
  completeEngineeringTask,
  failEngineeringTask,
  markEngineeringTaskRunning,
} from "../tasks/queue";
import type {
  EngineeringRun,
  EngineeringRunnerState,
  EngineeringStageExecutor,
  EngineeringStageResult,
} from "./types";

const STAGE_ORDER = [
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

const nextStage = (stage: EngineeringRun["stage"]): EngineeringRun["stage"] | undefined => {
  const index = STAGE_ORDER.indexOf(stage);
  return index >= 0 && index < STAGE_ORDER.length - 1 ? STAGE_ORDER[index + 1] : undefined;
};

export const createEngineeringRun = (
  task: EngineeringTask,
  now = new Date().toISOString(),
): EngineeringRunnerState => {
  const runningTask = markEngineeringTaskRunning(task);

  return {
    task: runningTask,
    run: {
      id: `${runningTask.id}-${runningTask.attempts}`,
      taskId: runningTask.id,
      stage: "INSPECT",
      status: "RUNNING",
      attempt: runningTask.attempts,
      startedAt: now,
    },
  };
};

export const advanceEngineeringRun = async (
  state: EngineeringRunnerState,
  executor: EngineeringStageExecutor,
): Promise<EngineeringRunnerState> => {
  const result: EngineeringStageResult = await executor(state);

  if (result.status === "COMPLETED") {
    const stage = result.nextStage ?? nextStage(state.run.stage);
    if (!stage) {
      return {
        task: completeEngineeringTask(state.task),
        run: {
          ...state.run,
          status: "COMPLETED",
          completedAt: new Date().toISOString(),
        },
      };
    }

    return {
      task: state.task,
      run: { ...state.run, stage },
    };
  }

  const status = result.status === "BLOCKED" ? "BLOCKED" : "FAILED";
  return {
    task: failEngineeringTask(state.task),
    run: {
      ...state.run,
      status,
      failureReason: result.reason ?? `Stage ${state.run.stage} did not complete`,
      completedAt: new Date().toISOString(),
    },
  };
};

export const runEngineeringTask = async (
  task: EngineeringTask,
  executors: Partial<Record<EngineeringRun["stage"], EngineeringStageExecutor>>,
): Promise<EngineeringRunnerState> => {
  let state = createEngineeringRun(task);

  while (state.run.status === "RUNNING") {
    const executor = executors[state.run.stage];
    if (!executor) {
      state = {
        task: failEngineeringTask(state.task),
        run: {
          ...state.run,
          status: "BLOCKED",
          failureReason: `No executor configured for ${state.run.stage}`,
          completedAt: new Date().toISOString(),
        },
      };
      break;
    }

    state = await advanceEngineeringRun(state, executor);
  }

  return state;
};
