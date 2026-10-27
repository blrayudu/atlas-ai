import { NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { listSourcePerformance } from "@/lib/sources/performance";
import { buildSourceRecommendations } from "@/lib/sources/recommendations";

export const runtime = "nodejs";

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const sources = await listSourcePerformance(business.id);
    return NextResponse.json({ recommendations: buildSourceRecommendations(sources) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load source recommendations." }, { status: 500 });
  }
}
