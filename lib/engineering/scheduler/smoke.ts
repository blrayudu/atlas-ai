import { selectNextApprovedEngineeringTask } from "./scheduler";
import type { EngineeringTask } from "../tasks/types";

const tasks: EngineeringTask[] = [
  { id: "BLOCKED", milestone: "BLOCKED", title: "blocked", scope: "", approval: "APPROVED", priority: 999, dependencies: ["missing"], status: "QUEUED", attempts: 0, maxAttempts: 3 },
  { id: "READY", milestone: "READY", title: "ready", scope: "", approval: "APPROVED", priority: 100, dependencies: [], status: "QUEUED", attempts: 0, maxAttempts: 3 },
];

const selected = selectNextApprovedEngineeringTask(tasks);
if (selected?.id !== "READY") throw new Error("scheduler selection contract failed");
console.log("ENG-9 scheduler smoke passed");
