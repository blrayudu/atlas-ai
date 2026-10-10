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

const STORAGE_KEY = "atlas-discovery-jobs";

function read(): DiscoveryJob[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as DiscoveryJob[];
  } catch {
    return [];
  }
}

function write(items: DiscoveryJob[]) {
  if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function getDiscoveryJob(id: string): DiscoveryJob | undefined {
  return read().find((job) => job.id === id);
}

export function getDiscoveryJobByIdempotencyKey(idempotencyKey: string): DiscoveryJob | undefined {
  return read().find((job) => job.idempotencyKey === idempotencyKey);
}

export function createDiscoveryJob(input: CreateDiscoveryJobInput, now = new Date()): DiscoveryJob {
  const existing = getDiscoveryJobByIdempotencyKey(input.idempotencyKey);
  if (existing) return existing;

  const job: DiscoveryJob = {
    ...input,
    id: crypto.randomUUID(),
    status: "QUEUED",
    attempts: 0,
    createdAt: now.toISOString(),
  };
  write([...read(), job]);
  return job;
}

function updateDiscoveryJob(id: string, patch: Partial<DiscoveryJob>): DiscoveryJob | undefined {
  const items = read();
  const index = items.findIndex((job) => job.id === id);
  if (index < 0) return undefined;
  const updated = { ...items[index], ...patch };
  items[index] = updated;
  write(items);
  return updated;
}

export function startDiscoveryJob(id: string, now = new Date()): DiscoveryJob | undefined {
  const job = getDiscoveryJob(id);
  if (!job || job.status === "COMPLETED" || job.status === "CANCELLED") return job;
  return updateDiscoveryJob(id, {
    status: "RUNNING",
    attempts: job.attempts + 1,
    startedAt: now.toISOString(),
    error: undefined,
  });
}

export function completeDiscoveryJob(id: string, now = new Date()): DiscoveryJob | undefined {
  return updateDiscoveryJob(id, { status: "COMPLETED", completedAt: now.toISOString(), error: undefined });
}

export function failDiscoveryJob(id: string, error: string, now = new Date()): DiscoveryJob | undefined {
  return updateDiscoveryJob(id, { status: "FAILED", completedAt: now.toISOString(), error });
}

export function cancelDiscoveryJob(id: string, now = new Date()): DiscoveryJob | undefined {
  const job = getDiscoveryJob(id);
  if (!job || job.status === "COMPLETED") return job;
  return updateDiscoveryJob(id, { status: "CANCELLED", completedAt: now.toISOString() });
}

export function listDiscoveryJobs(businessId: string): DiscoveryJob[] {
  return read().filter((job) => job.businessId === businessId);
}
