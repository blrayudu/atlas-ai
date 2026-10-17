import { NextRequest, NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { enqueueProductionJob, listProductionJobs } from "@/lib/infrastructure/supabase/job-queue";

export const runtime = "nodejs";

const JOB_KINDS = ["DISCOVERY_RUN", "INTELLIGENCE_REFRESH", "FOLLOW_UP_EXECUTION"] as const;
type JobKind = (typeof JOB_KINDS)[number];

function isJobKind(value: unknown): value is JobKind {
  return typeof value === "string" && JOB_KINDS.includes(value as JobKind);
}

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const jobs = await listProductionJobs(business.id);
    return NextResponse.json({ jobs }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load queued jobs." }, { status: 500 });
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

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Job payload is required." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  if (!isJobKind(payload.kind)) {
    return NextResponse.json({ error: "Unsupported job kind." }, { status: 400 });
  }

  if (payload.payload !== undefined && (!payload.payload || typeof payload.payload !== "object" || Array.isArray(payload.payload))) {
    return NextResponse.json({ error: "Job payload must be an object." }, { status: 400 });
  }

  if (payload.idempotencyKey !== undefined && typeof payload.idempotencyKey !== "string") {
    return NextResponse.json({ error: "Idempotency key must be a string." }, { status: 400 });
  }

  try {
    const job = await enqueueProductionJob(business.id, {
      kind: payload.kind,
      payload: payload.payload as Record<string, unknown> | undefined,
      idempotencyKey: typeof payload.idempotencyKey === "string" ? payload.idempotencyKey : undefined,
    });
    return NextResponse.json({ job }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to enqueue job." }, { status: 500 });
  }
}
