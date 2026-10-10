import type { DiscoveryJob, DiscoveryJobStatus } from "./jobs";

export type DiscoveryJobEvent = {
  id: string;
  jobId: string;
  businessId: string;
  status: DiscoveryJobStatus;
  attempt: number;
  detail?: string;
  createdAt: string;
};

export interface DiscoveryJobObserver {
  record(event: Omit<DiscoveryJobEvent, "id" | "createdAt">): DiscoveryJobEvent;
  list(businessId: string): DiscoveryJobEvent[];
}

const STORAGE_KEY = "atlas-discovery-job-events";

function readEvents(): DiscoveryJobEvent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as DiscoveryJobEvent[];
  } catch {
    return [];
  }
}

export function createLocalStorageDiscoveryJobObserver(): DiscoveryJobObserver {
  return {
    record(input) {
      const event: DiscoveryJobEvent = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...readEvents(), event]));
      }
      return event;
    },
    list(businessId) {
      return readEvents().filter((event) => event.businessId === businessId);
    },
  };
}

const defaultObserver = createLocalStorageDiscoveryJobObserver();

export function listDiscoveryJobEvents(businessId: string, observer?: DiscoveryJobObserver): DiscoveryJobEvent[] {
  return (observer ?? defaultObserver).list(businessId);
}

export function observeDiscoveryJob(
  job: DiscoveryJob,
  detail?: string,
  observer?: DiscoveryJobObserver,
): DiscoveryJobEvent {
  return (observer ?? defaultObserver).record({
    jobId: job.id,
    businessId: job.businessId,
    status: job.status,
    attempt: job.attempts,
    detail,
  });
}
