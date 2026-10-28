import { NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listProductionRevenueEvents } from "@/lib/infrastructure/supabase/revenue";

export const runtime = "nodejs";

type LifecycleStage = "OPPORTUNITY" | "LEAD" | "CONVERSATION" | "APPOINTMENT" | "CUSTOMER" | "REVENUE";

type LifecycleItem = {
  id: string;
  stage: LifecycleStage;
  occurredAt: string;
  leadId?: string;
  customerId?: string;
  appointmentId?: string;
  opportunityId?: string;
  status?: string;
  channel?: string;
  amount?: number;
  currency?: string;
  source?: string;
};

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const supabase = await createSupabaseServerClient();

  try {
    const [events, appointmentsResult, conversationsResult, customersResult] = await Promise.all([
      listProductionRevenueEvents(business.id),
      supabase
        .from("appointments")
        .select("id, lead_id, scheduled_at, status, created_at")
        .eq("business_id", business.id)
        .order("scheduled_at", { ascending: false }),
      supabase
        .from("conversations")
        .select("id, lead_id, channel, status, started_at, ended_at")
        .eq("business_id", business.id)
        .order("started_at", { ascending: false }),
      supabase
        .from("customers")
        .select("id, lead_id, status, converted_at")
        .eq("business_id", business.id)
        .order("converted_at", { ascending: false }),
    ]);

    if (appointmentsResult.error || conversationsResult.error || customersResult.error) {
      return NextResponse.json({ error: "Unable to load unified revenue lifecycle." }, { status: 500 });
    }

    const items: LifecycleItem[] = events.map((event) => ({
      id: event.id,
      stage:
        event.type === "OPPORTUNITY_CREATED" ? "OPPORTUNITY" :
        event.type === "LEAD_CREATED" ? "LEAD" :
        event.type === "APPOINTMENT_BOOKED" ? "APPOINTMENT" :
        event.type === "CUSTOMER_CONVERTED" ? "CUSTOMER" :
        event.type === "REVENUE_REALIZED" || event.type === "REFUND" ? "REVENUE" : "LEAD",
      occurredAt: event.occurredAt,
      leadId: event.leadId,
      customerId: event.customerId,
      appointmentId: event.appointmentId,
      opportunityId: event.opportunityId,
      channel: event.channel,
      amount: event.amount,
      currency: event.currency,
      source: event.source,
    }));

    for (const conversation of conversationsResult.data ?? []) {
      items.push({
        id: conversation.id,
        stage: "CONVERSATION",
        occurredAt: conversation.started_at,
        leadId: conversation.lead_id ?? undefined,
        status: conversation.status,
        channel: conversation.channel,
      });
    }

    for (const appointment of appointmentsResult.data ?? []) {
      items.push({
        id: appointment.id,
        stage: "APPOINTMENT",
        occurredAt: appointment.scheduled_at,
        leadId: appointment.lead_id,
        appointmentId: appointment.id,
        status: appointment.status,
      });
    }

    for (const customer of customersResult.data ?? []) {
      items.push({
        id: customer.id,
        stage: "CUSTOMER",
        occurredAt: customer.converted_at,
        leadId: customer.lead_id ?? undefined,
        customerId: customer.id,
        status: customer.status,
      });
    }

    items.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());

    const revenueEvents = events.filter((event) => event.type === "REVENUE_REALIZED");
    const refunds = events.filter((event) => event.type === "REFUND");
    const stageCounts = {
      opportunity: events.filter((event) => event.type === "OPPORTUNITY_CREATED").length,
      lead: events.filter((event) => event.type === "LEAD_CREATED").length,
      conversation: conversationsResult.data?.length ?? 0,
      appointment: appointmentsResult.data?.length ?? 0,
      customer: customersResult.data?.length ?? 0,
      revenue: revenueEvents.length,
    };

    const grossRevenue = revenueEvents.reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
    const refundsAmount = refunds.reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);

    return NextResponse.json(
      {
        stages: stageCounts,
        totals: {
          grossRevenue,
          refunds: refundsAmount,
          netRevenue: Math.max(0, grossRevenue - refundsAmount),
        },
        items: items.slice(0, 200),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to load unified revenue lifecycle." }, { status: 500 });
  }
}
