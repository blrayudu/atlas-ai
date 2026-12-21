import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createProductionSource, listProductionSources, updateProductionSource } from "@/lib/infrastructure/supabase/sources";
import { SOURCE_KINDS, SOURCE_STATUSES, type SourceKind, type SourceStatus } from "@/lib/sources/types";
export const runtime = "nodejs";
function sanitizeConfig(kind: SourceKind, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const value = input as Record<string, unknown>;
  if (kind === "CSV") {
    if (!Array.isArray(value.records)) return {};
    const records = value.records.slice(0, 250).flatMap((entry, index) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
      const row = entry as Record<string, unknown>;
      const text = (key: string, max: number) => typeof row[key] === "string" ? (row[key] as string).trim().slice(0, max) : "";
      const name = text("name", 120), email = text("email", 254), phone = text("phone", 40);
      if (!name || (!email && !phone)) return [];
      return [{ sourceReference: text("sourceReference", 80) || `csv-row-${index + 1}`, name, ...(email ? { email } : {}), ...(phone ? { phone } : {}), location: text("location", 120), serviceIntent: text("serviceIntent", 120), summary: text("summary", 500) }];
    });
    return { records };
  }
  if (kind === "PUBLIC_WEB") {
    const provider = typeof value.provider === "string" ? value.provider.trim().toUpperCase() : "";
    if (!["UK_FIND_TENDER", "EU_TED", "REMOTIVE", "REMOTE_OK"].includes(provider)) return {};
    const lookbackDays = typeof value.lookbackDays === "number" && Number.isInteger(value.lookbackDays) ? Math.min(30, Math.max(1, value.lookbackDays)) : 7;
    const cleanList = (input: unknown, max: number, length: number) => Array.isArray(input) ? input.slice(0, max).flatMap((item) => typeof item === "string" && item.trim() ? [item.trim().slice(0, length)] : []) : [];
    return { provider, lookbackDays, keywords: cleanList(value.keywords, 10, 60), cpvPrefixes: cleanList(value.cpvPrefixes, 10, 8), useProfileKeywords: value.useProfileKeywords !== false };
  }
  if (kind !== "API") return {};
  const provider = typeof value.provider === "string" ? value.provider.trim().toUpperCase() : "";
  if (provider === "YELP_FUSION") return { provider, location: typeof value.location === "string" ? value.location.trim().slice(0, 120) : "", term: typeof value.term === "string" ? value.term.trim().slice(0, 100) : "" };
  if (provider === "GOOGLE_PLACES") return { provider, location: typeof value.location === "string" ? value.location.trim().slice(0, 120) : "", term: typeof value.term === "string" ? value.term.trim().slice(0, 140) : "", regionCode: typeof value.regionCode === "string" ? value.regionCode.trim().slice(0, 2).toUpperCase() : "", openNow: value.openNow === true };
  return {};
}
export async function GET() { const business = await getCurrentBusiness(); if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); try { return NextResponse.json({ sources: await listProductionSources(business.id), runs: [] }, { headers: { "Cache-Control": "no-store" } }); } catch { return NextResponse.json({ error: "Unable to load discovery sources." }, { status: 500 }); } }
export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness(); if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid source payload." }, { status: 400 }); const value = body as Record<string, unknown>; const kind = value.kind as SourceKind;
  if (typeof value.sourceKey !== "string" || typeof value.name !== "string" || !SOURCE_KINDS.includes(kind)) return NextResponse.json({ error: "sourceKey, name, and a supported kind are required." }, { status: 400 }); if (kind === "API") return NextResponse.json({ error: "External API sources are disabled in the zero-cost prototype. Use CSV import or an explicitly supported free public source." }, { status: 400 }); const config = sanitizeConfig(kind, value.config); if (kind === "PUBLIC_WEB" && !["UK_FIND_TENDER", "EU_TED", "REMOTIVE", "REMOTE_OK"].includes(String(config.provider))) return NextResponse.json({ error: "Unsupported public source. Supported providers: UK_FIND_TENDER, EU_TED, REMOTIVE, REMOTE_OK." }, { status: 400 });
  try { return NextResponse.json({ source: await createProductionSource({ businessId: business.id, sourceKey: value.sourceKey.trim(), name: value.name.trim(), kind, description: typeof value.description === "string" ? value.description.trim() : undefined, config }) }, { status: 201 }); } catch { return NextResponse.json({ error: "Unable to create source." }, { status: 500 }); }
}
export async function PATCH(request: NextRequest) {
  const business = await getCurrentBusiness(); if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); let body: unknown; try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid source payload." }, { status: 400 }); const value = body as Record<string, unknown>;
  const patch: { enabled?: boolean; status?: SourceStatus; minOpportunityScore?: number; requireIdentity?: boolean; requireEvidence?: boolean } = {};
  if (typeof value.enabled === "boolean") patch.enabled = value.enabled;
  if (value.status !== undefined) { if (!SOURCE_STATUSES.includes(value.status as SourceStatus)) return NextResponse.json({ error: "Invalid source status." }, { status: 400 }); patch.status = value.status as SourceStatus; }
  if (value.minOpportunityScore !== undefined) { if (typeof value.minOpportunityScore !== "number" || !Number.isInteger(value.minOpportunityScore) || value.minOpportunityScore < 0 || value.minOpportunityScore > 100) return NextResponse.json({ error: "minOpportunityScore must be an integer from 0 to 100." }, { status: 400 }); patch.minOpportunityScore = value.minOpportunityScore; }
  if (value.requireIdentity !== undefined) { if (typeof value.requireIdentity !== "boolean") return NextResponse.json({ error: "requireIdentity must be boolean." }, { status: 400 }); patch.requireIdentity = value.requireIdentity; }
  if (value.requireEvidence !== undefined) { if (typeof value.requireEvidence !== "boolean") return NextResponse.json({ error: "requireEvidence must be boolean." }, { status: 400 }); patch.requireEvidence = value.requireEvidence; }
  if (typeof value.id !== "string" || Object.keys(patch).length === 0) return NextResponse.json({ error: "Source id and an update are required." }, { status: 400 });
  try { const source = await updateProductionSource(value.id, business.id, patch); if (!source) return NextResponse.json({ error: "Source not found." }, { status: 404 }); return NextResponse.json({ source }); } catch { return NextResponse.json({ error: "Unable to update source." }, { status: 500 }); }
}
