import { NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { convertOpportunityToLead } from "@/lib/infrastructure/supabase/leads";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  if (!id) return NextResponse.json({ error: "Opportunity id is required." }, { status: 400 });

  try {
    const lead = await convertOpportunityToLead(id, business.id);
    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to convert opportunity.";
    if (message.includes("OPPORTUNITY_NOT_FOUND")) {
      return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    }
    if (message.includes("OPPORTUNITY_NOT_READY")) {
      return NextResponse.json({ error: "Opportunity must be qualified, hot, or booked before conversion." }, { status: 409 });
    }
    if (message.includes("FORBIDDEN")) {
      return NextResponse.json({ error: "Opportunity is outside the current business." }, { status: 403 });
    }
    return NextResponse.json({ error: "Unable to convert opportunity." }, { status: 500 });
  }
}
