import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/infrastructure/supabase/server";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads/types";

export const runtime = "nodejs";

function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && LEAD_STATUSES.includes(value as LeadStatus);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Lead id is required." }, { status: 400 });

  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!isLeadStatus(status)) return NextResponse.json({ error: "Invalid lead status." }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("business_id", business.id)
    .select("id, business_id, name, email, phone, source, status, score, service, preferred_time, notes, created_at, updated_at")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Unable to update lead." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Lead not found." }, { status: 404 });

  return NextResponse.json({ lead: data }, { headers: { "Cache-Control": "no-store" } });
}
