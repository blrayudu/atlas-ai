import { createEngineeringExecutorMap } from "./registry";
import { SAFE_ENGINEERING_POLICY, createEngineeringPolicy } from "./policy";
import type { EngineeringRunnerState } from "../runner/types";

const state = {
  task: {
    id: "ENG-10",
    milestone: "ENG-10",
    title: "Controlled execution adapters",
    scope: "test",
    approval: "APPROVED",
    priority: 100,
    dependencies: [],
    status: "QUEUED",
    attempts: 0,
    maxAttempts: 3,
  },
  run: {
    id: "smoke-eng-10",
    taskId: "ENG-10",
    stage: "IMPLEMENT",
    status: "RUNNING",
    attempt: 1,
    startedAt: new Date(0).toISOString(),
  },
} satisfies EngineeringRunnerState;

export const runEngineeringAdapterSmoke = async (): Promise<void> => {
  const safe = createEngineeringExecutorMap(SAFE_ENGINEERING_POLICY);
  const blocked = await safe.IMPLEMENT?.(state);
  if (blocked?.status !== "BLOCKED") {
    throw new Error("Default engineering policy must block side-effecting execution");
  }

  const policy = createEngineeringPolicy(["IMPLEMENT_CODE"]);
  const implementation = createEngineeringExecutorMap(policy, {
    IMPLEMENT_CODE: {
      capability: "IMPLEMENT_CODE",
      execute: async () => ({ status: "COMPLETED" }),
    },
  });
  const completed = await implementation.IMPLEMENT?.(state);
  if (completed?.status !== "COMPLETED") {
    throw new Error("Allowlisted adapter must execute through the controlled boundary");
  }
};
