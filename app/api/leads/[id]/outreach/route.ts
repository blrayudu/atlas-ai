import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCustomerProfileForBusiness } from "@/lib/profiles/server-repository";
import { generateOutreachDraft, OUTREACH_TONES, OUTREACH_CHANNELS } from "@/lib/outreach/draft.mjs";
export const runtime = "nodejs";
// Outreach studio: generate + save a DRAFT. Atlas never sends outreach;
// a human reviews, approves (PATCH /api/outreach/[id]), copies and sends.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("outreach_drafts")
    .select("id, lead_id, opportunity_id, tone, channel, subject, body, status, approved_at, created_at, updated_at")
    .eq("business_id", business.id).eq("lead_id", id).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Outreach storage unavailable. The PR3 migration may not be applied yet.", code: "OUTREACH_STORAGE_UNAVAILABLE" }, { status: 503 });
  return NextResponse.json({ drafts: data }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const tone = OUTREACH_TONES.includes(body?.tone) ? body.tone : "PROFESSIONAL";
  const channel = OUTREACH_CHANNELS.includes(body?.channel) ? body.channel : "EMAIL";
  const supabase = await createSupabaseServerClient();
  const { data: lead } = await supabase.from("leads")
    .select("id, name, service, notes, opportunity_id, contactability")
    .eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (lead.contactability === "DO_NOT_CONTACT") {
    return NextResponse.json({ error: "This lead is marked do-not-contact." }, { status: 409 });
  }
  let opportunity = {};
  if (lead.opportunity_id) {
    const { data } = await supabase.from("opportunities")
      .select("summary, service_intent, source_url").eq("id", lead.opportunity_id)
      .eq("business_id", business.id).maybeSingle();
    if (data) opportunity = { summary: data.summary, serviceIntent: data.service_intent, sourceUrl: data.source_url };
  }
  const profile = await getCustomerProfileForBusiness(business.id).catch(() => null);
  const draft = generateOutreachDraft({ profile: profile ?? {}, lead, opportunity, tone,
    senderName: typeof body?.senderName === "string" && body.senderName.trim() ? body.senderName : (business.business_name ?? "") });
  const { data, error } = await supabase.from("outreach_drafts").insert({
    business_id: business.id, lead_id: id, opportunity_id: lead.opportunity_id,
    tone: draft.tone, channel, subject: draft.subject, body: draft.body, status: "DRAFT",
  }).select("id, lead_id, opportunity_id, tone, channel, subject, body, status, approved_at, created_at, updated_at").single();
  if (error) return NextResponse.json({ error: "Outreach storage unavailable. The PR3 migration may not be applied yet.", code: "OUTREACH_STORAGE_UNAVAILABLE", draft }, { status: 503 });
  return NextResponse.json({ draft: data, factsUsed: draft.factsUsed, autoSend: false }, { status: 201 });
}
