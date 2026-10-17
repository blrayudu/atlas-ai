import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { parseLeadCsv } from "@/lib/leads/import";
import { importProductionLeads } from "@/lib/infrastructure/supabase/lead-import";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("text/csv")) {
    return NextResponse.json({ error: "Upload a CSV file with content-type text/csv." }, { status: 415 });
  }

  try {
    const csv = await request.text();
    const rows = parseLeadCsv(csv);
    const summary = await importProductionLeads(business.id, rows);
    return NextResponse.json({ summary }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to import customer data.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
