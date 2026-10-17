import { NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { listProductionRevenueEvents } from "@/lib/infrastructure/supabase/revenue";
import { buildRevenueIntelligence } from "@/lib/intelligence";

export const runtime = "nodejs";

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const events = await listProductionRevenueEvents(business.id);
    const snapshot = buildRevenueIntelligence(business.id, events);
    return NextResponse.json({ snapshot }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to build revenue intelligence." }, { status: 500 });
  }
}
