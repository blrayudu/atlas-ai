import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseYouTubeRss, scoreBuyerSignals } from "@/lib/buyers/watchlist.mjs";
export const runtime = "nodejs";
// Public YouTube RSS only (no API key, no scraping). In-memory cache 6h
// per channel to stay polite; failures are reported honestly.
const cache = new Map<string, { at: number; xml: string }>();
const TTL = 6 * 60 * 60 * 1000;
export async function POST(_r: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: entry, error } = await supabase.from("buyer_watchlist").select("*")
    .eq("id", id).eq("business_id", business.id).single();
  if (error || !entry) return NextResponse.json({ error: "Entry not found or storage unavailable." }, { status: 404 });
  if (!entry.channel_id) return NextResponse.json(
    { error: "No YouTube channel ID for this entry. Add a youtube.com/channel/UC… URL to enable public upload signals. Other platforms are stored only — Atlas does not scrape them." },
    { status: 400 });
  let xml: string;
  const hit = cache.get(entry.channel_id);
  if (hit && Date.now() - hit.at < TTL) xml = hit.xml;
  else {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(entry.channel_id)}`,
      { headers: { "User-Agent": "AtlasAI/1.0 (+buyer watchlist RSS reader)" }, signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!res?.ok) return NextResponse.json(
      { error: `YouTube RSS unavailable (HTTP ${res?.status ?? "network"}). Try again later.` }, { status: 502 });
    xml = (await res.text()).slice(0, 2_000_000);
    cache.set(entry.channel_id, { at: Date.now(), xml });
  }
  const { videos } = parseYouTubeRss(xml);
  const signal = scoreBuyerSignals(videos);
  const { data: updated } = await supabase.from("buyer_watchlist")
    .update({ score: signal.score, last_signal: signal, last_checked_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", id).eq("business_id", business.id).select("*").single();
  return NextResponse.json({ entry: updated ?? entry, signal });
}
