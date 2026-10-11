import { createLocalStorageWorkerJobStore } from "./store";
import type {
  WorkerDefinition,
  WorkerJob,
  WorkerJobStore,
  WorkerRunResult,
} from "./types";

export type WorkerRunnerOptions = {
  store?: WorkerJobStore;
  now?: () => Date;
  retryDelayMs?: number;
};

function updateJob(store: WorkerJobStore, job: WorkerJob, patch: Partial<WorkerJob>): WorkerJob {
  return store.save({ ...job, ...patch });
}

function retryAt(now: Date, delayMs: number): string {
  return new Date(now.getTime() + delayMs).toISOString();
}

export function enqueueWorkerJob<TPayload>(
  input: Pick<WorkerJob<TPayload>, "businessId" | "type" | "payload"> &
    Partial<Pick<WorkerJob<TPayload>, "maxAttempts" | "runAfter">>,
  store: WorkerJobStore = createLocalStorageWorkerJobStore(),
  now = new Date(),
): WorkerJob<TPayload> {
  const job: WorkerJob<TPayload> = {
    id: crypto.randomUUID(),
    businessId: input.businessId,
    type: input.type,
    payload: input.payload,
    status: "QUEUED",
    attempts: 0,
    maxAttempts: Math.max(1, input.maxAttempts ?? 3),
    runAfter: input.runAfter ?? now.toISOString(),
    createdAt: now.toISOString(),
  };
  return store.save(job);
}

export function runDueWorkerJobs(
  definitions: WorkerDefinition[],
  options: WorkerRunnerOptions = {},
): WorkerRunResult[] {
  const store = options.store ?? createLocalStorageWorkerJobStore();
  const now = options.now?.() ?? new Date();
  const retryDelayMs = options.retryDelayMs ?? 30_000;
  const definitionsByType = new Map(definitions.map((definition) => [definition.type, definition]));
  const dueJobs = store.list().filter(
    (job) =>
      job.status === "QUEUED" &&
      new Date(job.runAfter).getTime() <= now.getTime() &&
      definitionsByType.has(job.type),
  );

  return dueJobs.map((job) => {
    const definition = definitionsByType.get(job.type);
    if (!definition) return { jobId: job.id, status: job.status, attempts: job.attempts };

    const running = updateJob(store, job, {
      status: "RUNNING",
      attempts: job.attempts + 1,
      startedAt: now.toISOString(),
      error: undefined,
      retryAt: undefined,
    });

    return Promise.resolve()
      .then(() =>
        definition.handler(running.payload, {
          businessId: running.businessId,
          jobId: running.id,
          attempt: running.attempts,
        }),
      )
      .then(
        () => {
          const completed = updateJob(store, running, {
            status: "COMPLETED",
            completedAt: new Date().toISOString(),
          });
          return {
            jobId: completed.id,
            status: completed.status,
            attempts: completed.attempts,
          } satisfies WorkerRunResult;
        },
        (error: unknown) => {
          const message = error instanceof Error ? error.message : "Worker failed.";
          const exhausted = running.attempts >= running.maxAttempts;
          const failed = updateJob(store, running, {
            status: exhausted ? "FAILED" : "QUEUED",
            completedAt: exhausted ? new Date().toISOString() : undefined,
            retryAt: exhausted ? undefined : retryAt(new Date(), retryDelayMs),
            runAfter: exhausted ? running.runAfter : retryAt(new Date(), retryDelayMs),
            error: message,
          });
          return {
            jobId: failed.id,
            status: failed.status,
            attempts: failed.attempts,
            error: failed.error,
          } satisfies WorkerRunResult;
        },
      )
      .then((result) => result);
  }) as unknown as WorkerRunResult[];
}
