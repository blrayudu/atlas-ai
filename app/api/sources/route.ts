import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createProductionSource, listProductionSources, updateProductionSource } from "@/lib/infrastructure/supabase/sources";
import { SOURCE_KINDS, SOURCE_STATUSES, type SourceKind, type SourceStatus } from "@/lib/sources/types";

export const runtime = "nodejs";

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try { return NextResponse.json({ sources: await listProductionSources(business.id), runs: [] }, { headers: { "Cache-Control": "no-store" } }); }
  catch { return NextResponse.json({ error: "Unable to load discovery sources." }, { status: 500 }); }
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid source payload." }, { status: 400 });
  const value = body as Record<string, unknown>;
  if (typeof value.sourceKey !== "string" || typeof value.name !== "string" || !SOURCE_KINDS.includes(value.kind as SourceKind)) {
    return NextResponse.json({ error: "sourceKey, name, and a supported kind are required." }, { status: 400 });
  }
  try { return NextResponse.json({ source: await createProductionSource({ businessId: business.id, sourceKey: value.sourceKey.trim(), name: value.name.trim(), kind: value.kind as SourceKind, description: typeof value.description === "string" ? value.description.trim() : undefined }) }, { status: 201 }); }
  catch { return NextResponse.json({ error: "Unable to create source." }, { status: 500 }); }
}

export async function PATCH(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid source payload." }, { status: 400 });
  const value = body as Record<string, unknown>;
  const patch: { enabled?: boolean; status?: SourceStatus } = {};
  if (typeof value.enabled === "boolean") patch.enabled = value.enabled;
  if (value.status !== undefined) {
    if (!SOURCE_STATUSES.includes(value.status as SourceStatus)) return NextResponse.json({ error: "Invalid source status." }, { status: 400 });
    patch.status = value.status as SourceStatus;
  }
  if (typeof value.id !== "string" || Object.keys(patch).length === 0) return NextResponse.json({ error: "Source id and an update are required." }, { status: 400 });
  try {
    const source = await updateProductionSource(value.id, business.id, patch);
    if (!source) return NextResponse.json({ error: "Source not found." }, { status: 404 });
    return NextResponse.json({ source });
  } catch { return NextResponse.json({ error: "Unable to update source." }, { status: 500 }); }
}
