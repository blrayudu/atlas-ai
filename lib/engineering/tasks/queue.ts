import type { EngineeringTask } from "./types";

const isDependencySatisfied = (task: EngineeringTask, tasks: EngineeringTask[]) =>
  task.dependencies.every((dependencyId) => {
    const dependency = tasks.find((candidate) => candidate.id === dependencyId);
    return dependency?.status === "COMPLETED";
  });

export const selectNextEngineeringTask = (
  tasks: readonly EngineeringTask[],
): EngineeringTask | null => {
  const eligible = tasks
    .filter((task) => task.approval === "APPROVED")
    .filter((task) => task.status === "QUEUED")
    .filter((task) => task.attempts < task.maxAttempts)
    .filter((task) => isDependencySatisfied(task, tasks as EngineeringTask[]))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));

  return eligible[0] ?? null;
};

export const markEngineeringTaskRunning = (
  task: EngineeringTask,
): EngineeringTask => ({
  ...task,
  status: "RUNNING",
  attempts: task.attempts + 1,
});

export const completeEngineeringTask = (
  task: EngineeringTask,
): EngineeringTask => ({
  ...task,
  status: "COMPLETED",
});

export const failEngineeringTask = (
  task: EngineeringTask,
): EngineeringTask => ({
  ...task,
  status: task.attempts >= task.maxAttempts ? "BLOCKED" : "FAILED",
});
