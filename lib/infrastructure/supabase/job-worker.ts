import { createSupabaseServiceClient } from "@/lib/supabase/service";

type JobStatus = "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";

export type ProductionJob = {
  id: string;
  business_id: string;
  kind: string;
  status: JobStatus;
  payload: Record<string, unknown>;
  idempotency_key: string | null;
  attempts: number;
  max_attempts: number;
  available_at: string;
  locked_at: string | null;
  completed_at: string | null;
  last_error: string | null;
  result: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

const JOB_COLUMNS = "id, business_id, kind, status, payload, idempotency_key, attempts, max_attempts, available_at, locked_at, completed_at, last_error, result, created_at, updated_at";

export async function recoverStaleProductionJobs(staleAfterSeconds = 900): Promise<number> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.rpc("recover_stale_job_queue_jobs", {
    p_stale_after_seconds: staleAfterSeconds,
  });

  if (error) throw error;
  return Number(data ?? 0);
}

export async function claimProductionJobs(limit = 10): Promise<ProductionJob[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.rpc("claim_job_queue_jobs", {
    p_limit: Math.max(1, Math.min(limit, 100)),
  });

  if (error) throw error;
  return (data ?? []) as ProductionJob[];
}

export async function claimProductionDiscoveryJob(jobId: string, businessId: string): Promise<ProductionJob | null> {
  const supabase = createSupabaseServiceClient();
  const { data: pending, error: readError } = await supabase
    .from("job_queue")
    .select(JOB_COLUMNS)
    .eq("id", jobId)
    .eq("business_id", businessId)
    .eq("kind", "DISCOVERY_RUN")
    .eq("status", "PENDING")
    .maybeSingle();

  if (readError) throw readError;
  if (!pending) return null;

  const { data, error } = await supabase
    .from("job_queue")
    .update({
      status: "RUNNING",
      attempts: Number(pending.attempts ?? 0) + 1,
      locked_at: new Date().toISOString(),
    })
    .eq("id", jobId)
    .eq("business_id", businessId)
    .eq("kind", "DISCOVERY_RUN")
    .eq("status", "PENDING")
    .select(JOB_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  return data ? (data as ProductionJob) : null;
}

export async function markProductionJobSucceeded(
  jobId: string,
  result: Record<string, unknown>,
): Promise<ProductionJob> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("job_queue")
    .update({
      status: "SUCCEEDED",
      result,
      completed_at: new Date().toISOString(),
      locked_at: null,
      last_error: null,
    })
    .eq("id", jobId)
    .eq("status", "RUNNING")
    .select(JOB_COLUMNS)
    .single();

  if (error) throw error;
  return data as ProductionJob;
}

export async function markProductionJobFailed(
  jobId: string,
  errorMessage: string,
  retry: boolean,
): Promise<ProductionJob> {
  const supabase = createSupabaseServiceClient();
  const nextStatus = retry ? "PENDING" : "FAILED";
  const nextAvailableAt = retry ? new Date(Date.now() + 30_000).toISOString() : new Date().toISOString();

  const { data, error } = await supabase
    .from("job_queue")
    .update({
      status: nextStatus,
      available_at: nextAvailableAt,
      locked_at: null,
      completed_at: retry ? null : new Date().toISOString(),
      last_error: errorMessage.slice(0, 2000),
    })
    .eq("id", jobId)
    .eq("status", "RUNNING")
    .select(JOB_COLUMNS)
    .single();

  if (error) throw error;
  return data as ProductionJob;
}
