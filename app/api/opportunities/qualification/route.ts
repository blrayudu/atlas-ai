import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { qualifyOpportunity } from "@/lib/opportunities/qualification";
import { getProductionOpportunities } from "@/lib/infrastructure/supabase/opportunities";
import type { Opportunity } from "@/lib/opportunities/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "Opportunity id is required." }, { status: 400 });

  try {
    const opportunities = await getProductionOpportunities(business.id, { search: id });
    const opportunity = opportunities.find((item: Opportunity) => item.id === id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });

    return NextResponse.json(
      { opportunityId: opportunity.id, qualification: qualifyOpportunity(opportunity) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to evaluate opportunity qualification." }, { status: 500 });
  }
}
