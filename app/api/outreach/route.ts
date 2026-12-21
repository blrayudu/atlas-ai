import { NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const runtime = "nodejs";
// Tenant-scoped list of outreach drafts for dashboard metrics.
// Cookie-scoped client + explicit business_id filter; RLS also applies.
export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("outreach_drafts")
    .select("id, lead_id, status, approved_at, created_at")
    .eq("business_id", business.id).order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json(
    { error: "Outreach storage unavailable. The PR3 migration may not be applied yet.", code: "OUTREACH_STORAGE_UNAVAILABLE", drafts: [] },
    { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ drafts: data }, { headers: { "Cache-Control": "no-store" } });
}
