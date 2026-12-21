import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateWatchlistEntry } from "@/lib/buyers/watchlist.mjs";
export const runtime = "nodejs";
const unavailable = () => NextResponse.json(
  { error: "Buyer watchlist storage unavailable. The buyer-watchlist migration may not be applied yet.", code: "BUYER_STORAGE_UNAVAILABLE", entries: [] },
  { status: 503, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("buyer_watchlist").select("*")
    .eq("business_id", business.id).order("score", { ascending: false }).limit(200);
  if (error) return unavailable();
  return NextResponse.json({ entries: data }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const v = validateWatchlistEntry(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("buyer_watchlist")
    .insert({ ...v.entry, business_id: business.id }).select("*").single();
  if (error) return error.code === "23505"
    ? NextResponse.json({ error: "This profile is already on your watchlist." }, { status: 409 })
    : unavailable();
  return NextResponse.json({ entry: data }, { status: 201 });
}
