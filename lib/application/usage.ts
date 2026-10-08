import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UsageMetric, UsageResult, UsageSnapshot } from "@/lib/usage/types";

type UsageRpcResult = {
  allowed: boolean;
  current: number;
  limit: number;
  metric: UsageMetric;
};

type UsageSnapshotRow = {
  month: string;
  plan: "free" | "pro" | "business";
  status: string;
  ai_messages: number;
  leads: number;
  appointments: number;
  ai_message_limit: number;
  lead_limit: number;
  appointment_limit: number;
};

export async function consumeUsage(
  businessId: string,
  metric: UsageMetric,
  amount = 1,
): Promise<UsageResult> {
  if (!businessId || amount < 1 || !Number.isInteger(amount)) {
    throw new Error("Invalid usage request.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("consume_usage", {
    target_business_id: businessId,
    usage_metric: metric,
    usage_amount: amount,
  });

  if (error) {
    throw error;
  }

  return data as UsageRpcResult;
}

export async function getUsageSnapshot(businessId: string): Promise<UsageSnapshot> {
  if (!businessId) {
    throw new Error("Business ID is required.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .rpc("get_usage_snapshot", { target_business_id: businessId })
    .single();

  if (error) {
    throw error;
  }

  const row = data as UsageSnapshotRow;

  return {
    month: row.month,
    plan: row.plan,
    status: row.status,
    aiMessages: row.ai_messages,
    leads: row.leads,
    appointments: row.appointments,
    limits: {
      aiMessages: row.ai_message_limit,
      leads: row.lead_limit,
      appointments: row.appointment_limit,
    },
  };
}
