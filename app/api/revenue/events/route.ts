import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { recordProductionRevenueEvent, listProductionRevenueEvents } from "@/lib/infrastructure/supabase/revenue";
import { REVENUE_EVENT_TYPES, type RevenueEventType } from "@/lib/revenue/types";

export const runtime = "nodejs";

function isRevenueEventType(value: unknown): value is RevenueEventType {
  return typeof value === "string" && REVENUE_EVENT_TYPES.includes(value as RevenueEventType);
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || value === null || typeof value === "string";
}

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const events = await listProductionRevenueEvents(business.id);
    return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load revenue events." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Revenue event payload is required." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  if (!isRevenueEventType(payload.type)) {
    return NextResponse.json({ error: "Invalid revenue event type." }, { status: 400 });
  }

  if (payload.amount !== undefined && (typeof payload.amount !== "number" || !Number.isFinite(payload.amount) || payload.amount < 0)) {
    return NextResponse.json({ error: "Amount must be a non-negative number." }, { status: 400 });
  }

  const stringFields = [
    "id",
    "occurredAt",
    "opportunityId",
    "leadId",
    "customerId",
    "appointmentId",
    "followUpActionId",
    "source",
    "channel",
    "currency",
  ];
  if (stringFields.some((field) => !isOptionalString(payload[field]))) {
    return NextResponse.json({ error: "Invalid revenue event field." }, { status: 400 });
  }

  try {
    const event = await recordProductionRevenueEvent(business.id, {
      id: typeof payload.id === "string" ? payload.id : undefined,
      type: payload.type,
      occurredAt: typeof payload.occurredAt === "string" ? payload.occurredAt : new Date().toISOString(),
      opportunityId: typeof payload.opportunityId === "string" ? payload.opportunityId : undefined,
      leadId: typeof payload.leadId === "string" ? payload.leadId : undefined,
      customerId: typeof payload.customerId === "string" ? payload.customerId : undefined,
      appointmentId: typeof payload.appointmentId === "string" ? payload.appointmentId : undefined,
      followUpActionId: typeof payload.followUpActionId === "string" ? payload.followUpActionId : undefined,
      source: typeof payload.source === "string" ? payload.source : undefined,
      channel: typeof payload.channel === "string" ? payload.channel : undefined,
      amount: typeof payload.amount === "number" ? payload.amount : 0,
      currency: typeof payload.currency === "string" ? payload.currency : "INR",
      metadata: payload.metadata && typeof payload.metadata === "object" && !Array.isArray(payload.metadata)
        ? payload.metadata as Record<string, unknown>
        : {},
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to record revenue event." }, { status: 500 });
  }
}
