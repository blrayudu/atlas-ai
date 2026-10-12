import { selectNextEngineeringTask } from "../tasks/queue";
import type { EngineeringTask } from "../tasks/types";
import { runEngineeringTask } from "../runner/runner";
import type { EngineeringSchedulerResult, EngineeringExecutorMap } from "./types";

export const selectNextApprovedEngineeringTask = (
  tasks: readonly EngineeringTask[],
): EngineeringTask | null => selectNextEngineeringTask(tasks);

export const executeNextEngineeringTask = async (
  tasks: readonly EngineeringTask[],
  executors: EngineeringExecutorMap,
): Promise<EngineeringSchedulerResult> => {
  const task = selectNextApprovedEngineeringTask(tasks);

  if (!task) {
    return {
      scheduler: {
        nextTask: null,
        state: "IDLE",
        reason: "No approved queued task is currently eligible.",
      },
    };
  }

  const run = await runEngineeringTask(task, executors);

  return {
    scheduler: {
      nextTask: task,
      state: run.run.status,
      reason: run.run.failureReason,
    },
    run,
  };
};
