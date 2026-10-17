import { createSupabaseServerClient } from "../../supabase/server";
import type { RevenueEvent, RevenueEventType } from "../../revenue/types";

type RevenueEventRow = {
  id: string;
  business_id: string;
  type: RevenueEventType;
  occurred_at: string;
  opportunity_id: string | null;
  lead_id: string | null;
  customer_id: string | null;
  appointment_id: string | null;
  follow_up_action_id: string | null;
  source: string | null;
  channel: string | null;
  amount: number;
  currency: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

const REVENUE_EVENT_COLUMNS =
  "id, business_id, type, occurred_at, opportunity_id, lead_id, customer_id, appointment_id, follow_up_action_id, source, channel, amount, currency, metadata, created_at";

function toRevenueEvent(row: RevenueEventRow): RevenueEvent {
  return {
    id: row.id,
    businessId: row.business_id,
    type: row.type,
    occurredAt: row.occurred_at,
    opportunityId: row.opportunity_id ?? undefined,
    leadId: row.lead_id ?? undefined,
    customerId: row.customer_id ?? undefined,
    appointmentId: row.appointment_id ?? undefined,
    followUpActionId: row.follow_up_action_id ?? undefined,
    source: row.source ?? undefined,
    channel: row.channel ?? undefined,
    amount: Number(row.amount),
    currency: row.currency,
    metadata: row.metadata,
  };
}

export async function listProductionRevenueEvents(businessId: string): Promise<RevenueEvent[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("revenue_events")
    .select(REVENUE_EVENT_COLUMNS)
    .eq("business_id", businessId)
    .order("occurred_at", { ascending: false });

  if (error) throw error;
  return (data as RevenueEventRow[]).map(toRevenueEvent);
}

export async function recordProductionRevenueEvent(
  businessId: string,
  input: Omit<RevenueEvent, "id" | "businessId"> & { id?: string },
): Promise<RevenueEvent> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("revenue_events")
    .insert({
      ...(input.id ? { id: input.id } : {}),
      business_id: businessId,
      type: input.type,
      occurred_at: input.occurredAt,
      opportunity_id: input.opportunityId ?? null,
      lead_id: input.leadId ?? null,
      customer_id: input.customerId ?? null,
      appointment_id: input.appointmentId ?? null,
      follow_up_action_id: input.followUpActionId ?? null,
      source: input.source ?? null,
      channel: input.channel ?? null,
      amount: input.amount ?? 0,
      currency: input.currency ?? "INR",
      metadata: input.metadata ?? {},
    })
    .select(REVENUE_EVENT_COLUMNS)
    .single();

  if (error) throw error;
  return toRevenueEvent(data as RevenueEventRow);
}
