import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordProductionRevenueEvent } from "@/lib/infrastructure/supabase/revenue";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id: customerId } = await params;
  if (!customerId) return NextResponse.json({ error: "Customer id is required." }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Revenue outcome payload is required." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const amount = payload.amount;
  const currency = payload.currency;
  const occurredAt = payload.occurredAt;
  const source = payload.source;
  const channel = payload.channel;

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Amount must be a positive number." }, { status: 400 });
  }
  if (currency !== undefined && (typeof currency !== "string" || currency.trim().length !== 3)) {
    return NextResponse.json({ error: "Currency must be a three-letter code." }, { status: 400 });
  }
  if (occurredAt !== undefined && (typeof occurredAt !== "string" || Number.isNaN(Date.parse(occurredAt)))) {
    return NextResponse.json({ error: "Occurred time must be a valid date." }, { status: 400 });
  }
  if (source !== undefined && typeof source !== "string") {
    return NextResponse.json({ error: "Source must be a string." }, { status: 400 });
  }
  if (channel !== undefined && typeof channel !== "string") {
    return NextResponse.json({ error: "Channel must be a string." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .select("id, business_id, lead_id, name, status")
    .eq("id", customerId)
    .eq("business_id", business.id)
    .maybeSingle();

  if (customerError) return NextResponse.json({ error: "Unable to validate customer." }, { status: 500 });
  if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  if (customer.status === "LOST") return NextResponse.json({ error: "A lost customer cannot receive a realized revenue outcome." }, { status: 409 });

  try {
    const event = await recordProductionRevenueEvent(business.id, {
      type: "REVENUE_REALIZED",
      occurredAt: typeof occurredAt === "string" ? new Date(occurredAt).toISOString() : new Date().toISOString(),
      leadId: customer.lead_id ?? undefined,
      customerId: customer.id,
      source: typeof source === "string" && source.trim() ? source.trim() : undefined,
      channel: typeof channel === "string" && channel.trim() ? channel.trim() : undefined,
      amount,
      currency: typeof currency === "string" ? currency.toUpperCase() : "INR",
      metadata: { outcome: "customer_revenue" },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to record revenue outcome." }, { status: 500 });
  }
}
