import type { WorkerJob, WorkerJobStore } from "./types";

const STORAGE_KEY = "atlas-worker-jobs";

function readJobs(): WorkerJob[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJobs(jobs: WorkerJob[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
}

export function createLocalStorageWorkerJobStore(): WorkerJobStore {
  return {
    get(id) {
      return readJobs().find((job) => job.id === id);
    },
    list() {
      return readJobs();
    },
    save(job) {
      const jobs = readJobs();
      const index = jobs.findIndex((candidate) => candidate.id === job.id);
      if (index === -1) jobs.push(job);
      else jobs[index] = job;
      writeJobs(jobs);
      return job;
    },
  };
}
