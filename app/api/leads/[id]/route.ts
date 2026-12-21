import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads/types";
import { canTransitionLeadStage } from "@/lib/leads/pipeline.mjs";
export const runtime = "nodejs";
function isLeadStatus(v: unknown): v is LeadStatus {
  return typeof v === "string" && LEAD_STATUSES.includes(v as LeadStatus);
}
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Lead id is required." }, { status: 400 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("leads").select("id, status")
    .eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!existing) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    if (!isLeadStatus(body.status)) return NextResponse.json({ error: "Invalid lead status." }, { status: 400 });
    if (!canTransitionLeadStage(existing.status, body.status, { reopen: body.reopen === true })) {
      return NextResponse.json({ error: `Cannot move a ${existing.status} lead to ${body.status} without reopening.` }, { status: 409 });
    }
    update.status = body.status;
    update.stage_changed_at = new Date().toISOString();
  }
  if (body.followUpAt !== undefined) {
    if (body.followUpAt !== null && Number.isNaN(Date.parse(body.followUpAt))) {
      return NextResponse.json({ error: "Invalid follow-up date." }, { status: 400 });
    }
    update.follow_up_at = body.followUpAt;
  }
  if (body.notes !== undefined) update.notes = String(body.notes).slice(0, 4000);
  const { data, error } = await supabase.from("leads").update(update)
    .eq("id", id).eq("business_id", business.id)
    .select("id, business_id, name, email, phone, source, status, score, service, preferred_time, notes, created_at, updated_at, opportunity_id, contact_route, contactability, stage_changed_at, follow_up_at")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to update lead. The PR3 migration may not be applied yet." }, { status: 503 });
  if (body.status && body.status !== existing.status) {
    await supabase.from("lead_stage_events").insert({
      business_id: business.id, lead_id: id, from_stage: existing.status, to_stage: body.status,
    });
  }
  return NextResponse.json({ lead: data }, { headers: { "Cache-Control": "no-store" } });
}
