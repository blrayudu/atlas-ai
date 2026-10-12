import fs from "node:fs";
import path from "node:path";

export type EngineeringQueueTask = {
  id: string;
  milestone: string;
  title: string;
  scope: string;
  approval: "APPROVED" | "HUMAN_REQUIRED";
  priority: number;
  dependencies: string[];
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "BLOCKED" | "CANCELLED";
  attempts: number;
  maxAttempts: number;
};

export type EngineeringStatus = {
  tasks: EngineeringQueueTask[];
  current?: EngineeringQueueTask;
  completed: number;
  total: number;
  percent: number;
  lastVerifiedCommit: string;
  lastVerifiedMilestone: string;
  nextTask?: EngineeringQueueTask;
};

const readQueue = (): { tasks: EngineeringQueueTask[] } => {
  const queuePath = path.join(process.cwd(), ".github", "engineering-queue.json");
  return JSON.parse(fs.readFileSync(queuePath, "utf8")) as { tasks: EngineeringQueueTask[] };
};

export const getEngineeringStatus = (): EngineeringStatus => {
  const { tasks } = readQueue();
  const completed = tasks.filter((task) => task.status === "COMPLETED").length;
  const current = tasks.find((task) => task.status === "RUNNING") ?? tasks.find((task) => task.status === "QUEUED");
  const nextTask = tasks.find((task) => task.approval === "APPROVED" && task.status === "QUEUED");

  return {
    tasks,
    current,
    completed,
    total: tasks.length,
    percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    lastVerifiedCommit: "38a922e9678344b2a34c1c1b3463f1046feaed4e",
    lastVerifiedMilestone: "ENG-6",
    nextTask,
  };
};
