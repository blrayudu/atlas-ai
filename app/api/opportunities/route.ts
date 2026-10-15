import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import {
  findProductionDuplicateOpportunity,
  getProductionOpportunities,
  saveProductionOpportunity,
  updateProductionOpportunityStatus,
} from "@/lib/infrastructure/supabase/opportunities";
import { OPPORTUNITY_STATUSES, type Opportunity, type OpportunityStatus } from "@/lib/opportunities/types";

export const runtime = "nodejs";

function isOpportunityStatus(value: unknown): value is OpportunityStatus {
  return typeof value === "string" && OPPORTUNITY_STATUSES.includes(value as OpportunityStatus);
}

function isOpportunityPayload(value: unknown): value is Opportunity {
  if (!value || typeof value !== "object") return false;
  const opportunity = value as Partial<Opportunity>;
  return (
    typeof opportunity.id === "string" &&
    typeof opportunity.summary === "string" &&
    opportunity.summary.trim().length > 0 &&
    typeof opportunity.score === "number" &&
    Number.isFinite(opportunity.score) &&
    opportunity.score >= 0 &&
    opportunity.score <= 100 &&
    isOpportunityStatus(opportunity.status) &&
    !!opportunity.source &&
    typeof opportunity.source === "object" &&
    Array.isArray(opportunity.signals) &&
    Array.isArray(opportunity.evidence)
  );
}

export async function GET(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const searchParams = request.nextUrl.searchParams;
  const statusParam = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  if (statusParam && statusParam !== "ALL" && !isOpportunityStatus(statusParam)) {
    return NextResponse.json({ error: "Invalid opportunity status." }, { status: 400 });
  }

  try {
    const opportunities = await getProductionOpportunities(business.id, {
      status: statusParam as OpportunityStatus | "ALL" | undefined,
      search,
    });

    return NextResponse.json(
      { opportunities },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to load opportunities." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!isOpportunityPayload(payload)) {
    return NextResponse.json({ error: "Invalid opportunity payload." }, { status: 400 });
  }

  const opportunity: Opportunity = {
    ...payload,
    businessId: business.id,
    updatedAt: new Date().toISOString(),
  };

  try {
    if (opportunity.duplicateKey) {
      const duplicate = await findProductionDuplicateOpportunity(opportunity.duplicateKey, business.id);
      if (duplicate && duplicate.id !== opportunity.id) {
        opportunity.status = "DUPLICATE";
      }
    }

    const saved = await saveProductionOpportunity(opportunity);
    return NextResponse.json({ opportunity: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to persist opportunity." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const { id, status } = payload as { id?: unknown; status?: unknown };
  if (typeof id !== "string" || !isOpportunityStatus(status)) {
    return NextResponse.json({ error: "Opportunity id and valid status are required." }, { status: 400 });
  }

  try {
    const opportunity = await updateProductionOpportunityStatus(id, status, business.id);
    if (!opportunity) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });

    return NextResponse.json({ opportunity });
  } catch {
    return NextResponse.json({ error: "Unable to update opportunity." }, { status: 500 });
  }
}
