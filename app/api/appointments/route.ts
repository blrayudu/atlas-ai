import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const STATUSES = ["CONFIRMED", "CANCELLED", "COMPLETED"] as const;
type AppointmentStatus = (typeof STATUSES)[number];

function isStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && STATUSES.includes(value as AppointmentStatus);
}

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("id, business_id, lead_id, scheduled_at, status, created_at")
    .eq("business_id", business.id)
    .order("scheduled_at", { ascending: true });

  if (error) return NextResponse.json({ error: "Unable to load appointments." }, { status: 500 });
  return NextResponse.json({ appointments: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const leadId = typeof body?.leadId === "string" ? body.leadId.trim() : "";
  const preferredTime = typeof body?.preferredTime === "string" ? body.preferredTime.trim() : "";
  if (!leadId || !preferredTime) return NextResponse.json({ error: "leadId and preferredTime are required." }, { status: 400 });

  const scheduledAt = new Date(preferredTime);
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "preferredTime must be a valid future date-time." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("id, status")
    .eq("id", leadId)
    .eq("business_id", business.id)
    .maybeSingle();

  if (leadError) return NextResponse.json({ error: "Unable to validate lead." }, { status: 500 });
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (lead.status === "LOST" || lead.status === "CONVERTED") return NextResponse.json({ error: "This lead cannot be booked." }, { status: 409 });

  const { data: appointment, error } = await supabase
    .from("appointments")
    .insert({ business_id: business.id, lead_id: leadId, scheduled_at: scheduledAt.toISOString(), status: "CONFIRMED" })
    .select("id, business_id, lead_id, scheduled_at, status, created_at")
    .single();

  if (error) return NextResponse.json({ error: "Unable to create appointment." }, { status: 500 });

  const { error: leadUpdateError } = await supabase
    .from("leads")
    .update({ status: "BOOKED", updated_at: new Date().toISOString() })
    .eq("id", leadId)
    .eq("business_id", business.id);

  if (leadUpdateError) return NextResponse.json({ appointment, warning: "Appointment created, but lead status could not be updated." });
  return NextResponse.json({ appointment }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if (!id || !isStatus(body?.status)) return NextResponse.json({ error: "Appointment id and valid status are required." }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: body.status })
    .eq("id", id)
    .eq("business_id", business.id)
    .select("id, business_id, lead_id, scheduled_at, status, created_at")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Unable to update appointment." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  return NextResponse.json({ appointment: data }, { headers: { "Cache-Control": "no-store" } });
}
