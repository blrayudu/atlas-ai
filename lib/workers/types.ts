export const WORKER_JOB_STATUSES = ["QUEUED", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"] as const;
export type WorkerJobStatus = (typeof WORKER_JOB_STATUSES)[number];

export type WorkerJob<TPayload = unknown> = {
  id: string;
  businessId: string;
  type: string;
  payload: TPayload;
  status: WorkerJobStatus;
  attempts: number;
  maxAttempts: number;
  runAfter: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  retryAt?: string;
  error?: string;
};

export type WorkerExecutionContext = {
  businessId: string;
  jobId: string;
  attempt: number;
  signal?: AbortSignal;
};

export type WorkerHandler<TPayload = unknown> = (
  payload: TPayload,
  context: WorkerExecutionContext,
) => Promise<void> | void;

export type WorkerDefinition<TPayload = unknown> = {
  type: string;
  handler: WorkerHandler<TPayload>;
};

export type WorkerJobStore = {
  get(id: string): WorkerJob | undefined;
  list(): WorkerJob[];
  save(job: WorkerJob): WorkerJob;
};

export type WorkerRunResult = {
  jobId: string;
  status: WorkerJobStatus;
  attempts: number;
  error?: string;
};
