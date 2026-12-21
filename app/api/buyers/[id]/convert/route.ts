import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildBuyerLead, generateBuyerOutreach } from "@/lib/buyers/watchlist.mjs";
export const runtime = "nodejs";
// Convert a watchlist buyer into a lead (dedupe via source key) and create
// an approval-gated outreach draft referencing the latest public video.
// Nothing is ever sent automatically.
export async function POST(_r: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: entry, error } = await supabase.from("buyer_watchlist").select("*")
    .eq("id", id).eq("business_id", business.id).single();
  if (error || !entry) return NextResponse.json({ error: "Entry not found or storage unavailable." }, { status: 404 });
  const source = `buyer-watchlist:${entry.id}`;
  const { data: existing } = await supabase.from("leads").select("*")
    .eq("business_id", business.id).eq("source", source).maybeSingle();
  let lead = existing;
  if (!lead) {
    const payload = buildBuyerLead(entry, entry.last_signal, business.id);
    const ins = await supabase.from("leads").insert(payload).select("*").single();
    if (ins.error) return NextResponse.json({ error: "Lead storage unavailable. Migrations may not be applied yet." }, { status: 503 });
    lead = ins.data;
    await supabase.from("buyer_watchlist").update({ converted_lead_id: lead.id })
      .eq("id", id).eq("business_id", business.id);
  }
  const draft = generateBuyerOutreach({ entry, signal: entry.last_signal || {},
    senderName: (business as { business_name?: string }).business_name || "" });
  const { data: savedDraft } = await supabase.from("outreach_drafts").insert({
    business_id: business.id, lead_id: lead.id, tone: draft.tone, channel: "MESSAGE",
    subject: draft.subject, body: draft.body, status: "DRAFT",
  }).select("*").single();
  return NextResponse.json({ lead, draft: savedDraft ?? draft, alreadyExisted: Boolean(existing) });
}
