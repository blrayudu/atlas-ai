import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { convertOpportunityToLead } from "@/lib/infrastructure/supabase/leads";
import { getProductionOpportunities } from "@/lib/infrastructure/supabase/opportunities";
import { qualifyOpportunity } from "@/lib/opportunities/qualification";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || typeof (payload as { opportunityId?: unknown }).opportunityId !== "string") {
    return NextResponse.json({ error: "Opportunity id is required." }, { status: 400 });
  }

  const opportunityId = (payload as { opportunityId: string }).opportunityId;

  try {
    const opportunities = await getProductionOpportunities(business.id, { status: "ALL" });
    const opportunity = opportunities.find((item) => item.id === opportunityId);

    if (!opportunity) {
      return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    }

    if (opportunity.leadId) {
      return NextResponse.json({ error: "Opportunity is already linked to a lead." }, { status: 409 });
    }

    const qualification = qualifyOpportunity(opportunity);
    if (!qualification.leadReady) {
      return NextResponse.json(
        {
          error: "Opportunity is not lead-ready.",
          qualification,
        },
        { status: 422 },
      );
    }

    const lead = await convertOpportunityToLead(opportunityId, business.id);

    return NextResponse.json(
      { opportunityId, lead, qualification },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to convert opportunity to lead." }, { status: 500 });
  }
}
