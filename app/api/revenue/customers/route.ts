import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createProductionCustomer, listProductionCustomers } from "@/lib/infrastructure/supabase/customers";

export const runtime = "nodejs";

const STATUSES = ["ACTIVE", "INACTIVE", "LOST"] as const;
type CustomerStatus = (typeof STATUSES)[number];

function isStatus(value: unknown): value is CustomerStatus {
  return typeof value === "string" && STATUSES.includes(value as CustomerStatus);
}

function optionalString(value: unknown): value is string | undefined {
  return value === undefined || value === null || typeof value === "string";
}

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const customers = await listProductionCustomers(business.id);
    return NextResponse.json({ customers }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load customers." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") return NextResponse.json({ error: "Customer payload is required." }, { status: 400 });
  const payload = body as Record<string, unknown>;

  for (const field of ["leadId", "opportunityId", "name", "email", "phone", "convertedAt", "externalReference"]) {
    if (!optionalString(payload[field])) return NextResponse.json({ error: `Invalid ${field}.` }, { status: 400 });
  }

  if (payload.status !== undefined && !isStatus(payload.status)) {
    return NextResponse.json({ error: "Invalid customer status." }, { status: 400 });
  }

  try {
    const customer = await createProductionCustomer(business.id, {
      leadId: typeof payload.leadId === "string" ? payload.leadId : undefined,
      opportunityId: typeof payload.opportunityId === "string" ? payload.opportunityId : undefined,
      name: typeof payload.name === "string" ? payload.name : undefined,
      email: typeof payload.email === "string" ? payload.email : undefined,
      phone: typeof payload.phone === "string" ? payload.phone : undefined,
      status: isStatus(payload.status) ? payload.status : undefined,
      convertedAt: typeof payload.convertedAt === "string" ? payload.convertedAt : undefined,
      externalReference: typeof payload.externalReference === "string" ? payload.externalReference : undefined,
      metadata: payload.metadata && typeof payload.metadata === "object" && !Array.isArray(payload.metadata)
        ? payload.metadata as Record<string, unknown>
        : {},
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create customer." }, { status: 500 });
  }
}
