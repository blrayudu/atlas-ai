import assert from "node:assert/strict";
import { createEngineeringRun, runEngineeringTask } from "../../lib/engineering/runner/runner.js";

const task = {
  id: "SMOKE",
  milestone: "ENG-5",
  title: "Runner smoke task",
  scope: "Exercise the deterministic runner lifecycle.",
  approval: "APPROVED",
  priority: 1,
  dependencies: [],
  status: "QUEUED",
  attempts: 0,
  maxAttempts: 1,
};

const stages = [];
const state = await runEngineeringTask(task, {
  INSPECT: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  PLAN: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  IMPLEMENT: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  VALIDATE: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  REPAIR: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  PR: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  GATE: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  MERGE: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
  VERIFY: async (current) => {
    stages.push(current.run.stage);
    return { status: "COMPLETED" };
  },
});

assert.equal(state.run.status, "COMPLETED");
assert.equal(state.task.status, "COMPLETED");
assert.deepEqual(stages, [
  "INSPECT",
  "PLAN",
  "IMPLEMENT",
  "VALIDATE",
  "REPAIR",
  "PR",
  "GATE",
  "MERGE",
  "VERIFY",
]);

const missingExecutor = await runEngineeringTask(task, {});
assert.equal(missingExecutor.run.status, "BLOCKED");
assert.match(missingExecutor.run.failureReason, /No executor configured/);

const initial = createEngineeringRun(task, "2026-01-01T00:00:00.000Z");
assert.equal(initial.run.stage, "INSPECT");
assert.equal(initial.task.attempts, 1);

console.log("ENG-5 runner smoke validation passed");
