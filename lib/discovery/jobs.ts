import { createLocalStorageDiscoveryJobStore, type DiscoveryJobStore } from "./job-store";
import { createLocalStorageDiscoveryJobObserver, observeDiscoveryJob, type DiscoveryJobObserver } from "./job-observability";

export const DISCOVERY_JOB_STATUSES = ["QUEUED", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"] as const;
export type DiscoveryJobStatus = (typeof DISCOVERY_JOB_STATUSES)[number];

export type DiscoveryJob = {
  id: string;
  businessId: string;
  scheduleId: string;
  idempotencyKey: string;
  status: DiscoveryJobStatus;
  attempts: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  retryAt?: string;
  error?: string;
};

export type CreateDiscoveryJobInput = Pick<DiscoveryJob, "businessId" | "scheduleId" | "idempotencyKey">;

const defaultStore = createLocalStorageDiscoveryJobStore();
const defaultObserver = createLocalStorageDiscoveryJobObserver();

function resolveStore(store?: DiscoveryJobStore): DiscoveryJobStore {
  return store ?? defaultStore;
}

function resolveObserver(observer?: DiscoveryJobObserver): DiscoveryJobObserver {
  return observer ?? defaultObserver;
}

export function getDiscoveryJob(id: string, store?: DiscoveryJobStore): DiscoveryJob | undefined {
  return resolveStore(store).get(id);
}

export function getDiscoveryJobByIdempotencyKey(
  idempotencyKey: string,
  store?: DiscoveryJobStore,
): DiscoveryJob | undefined {
  return resolveStore(store).getByIdempotencyKey(idempotencyKey);
}

export function createDiscoveryJob(
  input: CreateDiscoveryJobInput,
  now = new Date(),
  store?: DiscoveryJobStore,
  observer?: DiscoveryJobObserver,
): DiscoveryJob {
  const jobStore = resolveStore(store);
  const existing = jobStore.getByIdempotencyKey(input.idempotencyKey);
  if (existing) return existing;

  const job: DiscoveryJob = {
    ...input,
    id: crypto.randomUUID(),
    status: "QUEUED",
    attempts: 0,
    createdAt: now.toISOString(),
  };
  const saved = jobStore.save(job);
  observeDiscoveryJob(saved, "Job queued.", resolveObserver(observer));
  return saved;
}

function updateDiscoveryJob(
  id: string,
  patch: Partial<DiscoveryJob>,
  detail: string,
  store?: DiscoveryJobStore,
  observer?: DiscoveryJobObserver,
): DiscoveryJob | undefined {
  const jobStore = resolveStore(store);
  const job = jobStore.get(id);
  if (!job) return undefined;
  const updated = jobStore.save({ ...job, ...patch });
  observeDiscoveryJob(updated, detail, resolveObserver(observer));
  return updated;
}

export function startDiscoveryJob(
  id: string,
  now = new Date(),
  store?: DiscoveryJobStore,
  observer?: DiscoveryJobObserver,
): DiscoveryJob | undefined {
  const job = getDiscoveryJob(id, store);
  if (!job || job.status === "COMPLETED" || job.status === "CANCELLED") return job;
  return updateDiscoveryJob(
    id,
    {
      status: "RUNNING",
      attempts: job.attempts + 1,
      startedAt: now.toISOString(),
      error: undefined,
      retryAt: undefined,
    },
    "Job started.",
    store,
    observer,
  );
}

export function completeDiscoveryJob(
  id: string,
  now = new Date(),
  store?: DiscoveryJobStore,
  observer?: DiscoveryJobObserver,
): DiscoveryJob | undefined {
  return updateDiscoveryJob(
    id,
    { status: "COMPLETED", completedAt: now.toISOString(), error: undefined, retryAt: undefined },
    "Job completed.",
    store,
    observer,
  );
}

export function failDiscoveryJob(
  id: string,
  error: string,
  now = new Date(),
  retryAt?: string,
  store?: DiscoveryJobStore,
  observer?: DiscoveryJobObserver,
): DiscoveryJob | undefined {
  return updateDiscoveryJob(
    id,
    { status: "FAILED", completedAt: now.toISOString(), error, retryAt },
    retryAt ? `Job failed: ${error}. Retry scheduled for ${retryAt}.` : `Job failed: ${error}`,
    store,
    observer,
  );
}

export function cancelDiscoveryJob(
  id: string,
  now = new Date(),
  store?: DiscoveryJobStore,
  observer?: DiscoveryJobObserver,
): DiscoveryJob | undefined {
  const job = getDiscoveryJob(id, store);
  if (!job || job.status === "COMPLETED") return job;
  return updateDiscoveryJob(
    id,
    { status: "CANCELLED", completedAt: now.toISOString(), retryAt: undefined },
    "Job cancelled.",
    store,
    observer,
  );
}

export function listDiscoveryJobs(businessId: string, store?: DiscoveryJobStore): DiscoveryJob[] {
  return resolveStore(store).list().filter((job) => job.businessId === businessId);
}
