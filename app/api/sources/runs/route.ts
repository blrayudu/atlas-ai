import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth/tenant";
import { enqueueProductionJob } from "@/lib/infrastructure/supabase/job-queue";
import { runProductionDiscoveryJob } from "@/lib/jobs/worker";
import { listProductionSources, listProductionDiscoveryRuns, requestProductionDiscoveryRun } from "@/lib/infrastructure/supabase/sources";

export const runtime = "nodejs";

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    return NextResponse.json({ runs: await listProductionDiscoveryRuns(business.id) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load discovery runs." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || typeof (body as Record<string, unknown>).sourceId !== "string") {
    return NextResponse.json({ error: "sourceId is required." }, { status: 400 });
  }

  try {
    const sourceId = (body as Record<string, unknown>).sourceId as string;
    const run = await requestProductionDiscoveryRun(sourceId, business.id);
    if (!run) return NextResponse.json({ error: "Source not found." }, { status: 404 });

    const source = (await listProductionSources(business.id)).find((item) => item.id === sourceId);
    if (!source) return NextResponse.json({ error: "Source not found." }, { status: 404 });

    const job = await enqueueProductionJob(business.id, {
      kind: "DISCOVERY_RUN",
      payload: { runId: run.id, sourceId: source.id, sourceKind: source.kind },
      idempotencyKey: `discovery-run:${run.id}`,
      maxAttempts: 3,
    });

    const result = await runProductionDiscoveryJob(job.id, business.id);
    const completedRuns = await listProductionDiscoveryRuns(business.id);
    const completedRun = completedRuns.find((item) => item.id === run.id) ?? run;

    return NextResponse.json({ run: completedRun, jobId: job.id, result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to request discovery run.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
