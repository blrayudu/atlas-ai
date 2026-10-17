import { createSupabaseServerClient } from "../../supabase/server";

type JobQueueRow = {
  id: string;
  business_id: string;
  kind: string;
  status: "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
  payload: Record<string, unknown>;
  idempotency_key: string | null;
  attempts: number;
  max_attempts: number;
  available_at: string;
  locked_at: string | null;
  completed_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

const JOB_COLUMNS = "id, business_id, kind, status, payload, idempotency_key, attempts, max_attempts, available_at, locked_at, completed_at, last_error, created_at, updated_at";

export type EnqueueJobInput = {
  kind: string;
  payload?: Record<string, unknown>;
  idempotencyKey?: string;
  maxAttempts?: number;
  availableAt?: string;
};

export async function enqueueProductionJob(businessId: string, input: EnqueueJobInput): Promise<JobQueueRow> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("job_queue")
    .insert({
      business_id: businessId,
      kind: input.kind,
      payload: input.payload ?? {},
      idempotency_key: input.idempotencyKey ?? null,
      max_attempts: input.maxAttempts ?? 5,
      available_at: input.availableAt ?? new Date().toISOString(),
    })
    .select(JOB_COLUMNS)
    .single();

  if (error) throw error;
  return data as JobQueueRow;
}

export async function listProductionJobs(businessId: string, limit = 50): Promise<JobQueueRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("job_queue")
    .select(JOB_COLUMNS)
    .eq("business_id", businessId)
    .order("created_at", { ascending: false })
    .limit(Math.max(1, Math.min(limit, 100)));

  if (error) throw error;
  return (data ?? []) as JobQueueRow[];
}
