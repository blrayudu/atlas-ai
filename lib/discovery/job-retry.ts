import type { DiscoveryJob } from "./jobs";

export type DiscoveryJobRetryPolicy = {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
};

export const DEFAULT_DISCOVERY_JOB_RETRY_POLICY: DiscoveryJobRetryPolicy = {
  maxAttempts: 3,
  baseDelayMs: 60_000,
  maxDelayMs: 60 * 60_000,
};

export type DiscoveryJobRetryDecision = {
  retryable: boolean;
  retryAt?: string;
  delayMs?: number;
  reason: string;
};

export function getDiscoveryJobRetryDecision(
  job: Pick<DiscoveryJob, "attempts" | "status">,
  now = new Date(),
  policy: DiscoveryJobRetryPolicy = DEFAULT_DISCOVERY_JOB_RETRY_POLICY,
): DiscoveryJobRetryDecision {
  if (job.status !== "FAILED") {
    return { retryable: false, reason: "Only failed jobs can be retried." };
  }

  if (policy.maxAttempts < 1 || job.attempts >= policy.maxAttempts) {
    return { retryable: false, reason: "Maximum retry attempts reached." };
  }

  const delayMs = Math.min(
    policy.baseDelayMs * 2 ** Math.max(job.attempts - 1, 0),
    policy.maxDelayMs,
  );
  return {
    retryable: true,
    delayMs,
    retryAt: new Date(now.getTime() + delayMs).toISOString(),
    reason: "Retry is permitted by policy.",
  };
}

export function isDiscoveryJobRetryDue(
  job: Pick<DiscoveryJob, "attempts" | "status" | "retryAt">,
  now = new Date(),
  policy: DiscoveryJobRetryPolicy = DEFAULT_DISCOVERY_JOB_RETRY_POLICY,
): boolean {
  if (job.status !== "FAILED") return false;
  if (job.attempts >= policy.maxAttempts) return false;
  return Boolean(job.retryAt && new Date(job.retryAt).getTime() <= now.getTime());
}
