import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateWatchlistEntry } from "@/lib/buyers/watchlist.mjs";
export const runtime = "nodejs";
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const v = validateWatchlistEntry(await request.json().catch(() => ({})));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("buyer_watchlist")
    .update({ ...v.entry, updated_at: new Date().toISOString() })
    .eq("id", id).eq("business_id", business.id).select("*").single();
  if (error) return NextResponse.json({ error: "Entry not found or storage unavailable." }, { status: 404 });
  return NextResponse.json({ entry: data });
}
export async function DELETE(_r: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("buyer_watchlist").delete()
    .eq("id", id).eq("business_id", business.id);
  if (error) return NextResponse.json({ error: "Unable to delete entry." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
