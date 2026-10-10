import { createLocalStorageDiscoveryJobStore, type DiscoveryJobStore } from "./job-store";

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
  error?: string;
};

export type CreateDiscoveryJobInput = Pick<DiscoveryJob, "businessId" | "scheduleId" | "idempotencyKey">;

const defaultStore = createLocalStorageDiscoveryJobStore();

function resolveStore(store?: DiscoveryJobStore): DiscoveryJobStore {
  return store ?? defaultStore;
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
  return jobStore.save(job);
}

function updateDiscoveryJob(
  id: string,
  patch: Partial<DiscoveryJob>,
  store?: DiscoveryJobStore,
): DiscoveryJob | undefined {
  const jobStore = resolveStore(store);
  const job = jobStore.get(id);
  if (!job) return undefined;
  return jobStore.save({ ...job, ...patch });
}

export function startDiscoveryJob(
  id: string,
  now = new Date(),
  store?: DiscoveryJobStore,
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
    },
    store,
  );
}

export function completeDiscoveryJob(
  id: string,
  now = new Date(),
  store?: DiscoveryJobStore,
): DiscoveryJob | undefined {
  return updateDiscoveryJob(id, { status: "COMPLETED", completedAt: now.toISOString(), error: undefined }, store);
}

export function failDiscoveryJob(
  id: string,
  error: string,
  now = new Date(),
  store?: DiscoveryJobStore,
): DiscoveryJob | undefined {
  return updateDiscoveryJob(id, { status: "FAILED", completedAt: now.toISOString(), error }, store);
}

export function cancelDiscoveryJob(
  id: string,
  now = new Date(),
  store?: DiscoveryJobStore,
): DiscoveryJob | undefined {
  const job = getDiscoveryJob(id, store);
  if (!job || job.status === "COMPLETED") return job;
  return updateDiscoveryJob(id, { status: "CANCELLED", completedAt: now.toISOString() }, store);
}

export function listDiscoveryJobs(businessId: string, store?: DiscoveryJobStore): DiscoveryJob[] {
  return resolveStore(store).list().filter((job) => job.businessId === businessId);
}
