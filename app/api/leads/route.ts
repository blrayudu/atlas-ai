import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { getProductionLeads } from "@/lib/infrastructure/supabase/leads";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads/types";

export const runtime = "nodejs";

function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && LEAD_STATUSES.includes(value as LeadStatus);
}

export async function GET(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const searchParams = request.nextUrl.searchParams;
  const statusParam = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  if (statusParam && statusParam !== "ALL" && !isLeadStatus(statusParam)) {
    return NextResponse.json({ error: "Invalid lead status." }, { status: 400 });
  }

  try {
    const leads = await getProductionLeads(business.id, {
      status: statusParam as LeadStatus | "ALL" | undefined,
      search,
    });
    return NextResponse.json({ leads }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load leads." }, { status: 500 });
  }
}
