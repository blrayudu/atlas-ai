import type { EngineeringTask } from "../tasks/types";
import { runEngineeringTask } from "../runner/runner";
import type { EngineeringStageExecutor } from "../runner/types";
import type { EngineeringRunRecord, EngineeringRunStore } from "./types";

export const runAndPersistEngineeringTask = async (
  task: EngineeringTask,
  executors: Partial<Record<EngineeringRunRecord["stage"], EngineeringStageExecutor>>,
  store: EngineeringRunStore,
  now = new Date().toISOString(),
) => {
  const state = await runEngineeringTask(task, executors);
  const record: EngineeringRunRecord = {
    id: state.run.id,
    taskId: state.run.taskId,
    attempt: state.run.attempt,
    stage: state.run.stage,
    status: state.run.status,
    startedAt: state.run.startedAt,
    updatedAt: now,
    completedAt: state.run.completedAt,
    failureReason: state.run.failureReason,
  };

  await store.saveRun(record);
  await store.appendAudit({
    id: `${record.id}-final`,
    runId: record.id,
    taskId: record.taskId,
    stage: record.stage,
    event:
      record.status === "COMPLETED"
        ? "COMPLETED"
        : record.status === "BLOCKED"
          ? "BLOCKED"
          : "FAILED",
    message: record.failureReason,
    at: record.updatedAt,
  });

  return state;
};