import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateDraftEdit } from "@/lib/outreach/draft.mjs";
export const runtime = "nodejs";
// Edit / approve / archive a draft. Approval only marks it ready for the
// human to copy and send themselves — there is deliberately no send action.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  if (body.action === "send") return NextResponse.json({ error: "Atlas never sends outreach automatically. Approve the draft, copy it, and send it yourself." }, { status: 403 });
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.body !== undefined) {
    const v = validateDraftEdit(body.body);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
    update.body = v.body; update.status = "DRAFT"; update.approved_at = null;
  }
  if (body.subject !== undefined) update.subject = String(body.subject).slice(0, 300);
  if (body.action === "approve") { update.status = "APPROVED"; update.approved_at = new Date().toISOString(); }
  if (body.action === "archive") update.status = "ARCHIVED";
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("outreach_drafts").update(update)
    .eq("id", id).eq("business_id", business.id)
    .select("id, lead_id, opportunity_id, tone, channel, subject, body, status, approved_at, created_at, updated_at").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to update draft." }, { status: 503 });
  if (!data) return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  return NextResponse.json({ draft: data, autoSend: false });
}
