import { NextRequest, NextResponse } from "next/server";

import { runProductionJobWorker } from "@/lib/jobs/worker";

export const runtime = "nodejs";

function getWorkerSecret() {
  const secret = process.env.ATLAS_WORKER_SECRET;
  if (!secret) throw new Error("ATLAS_WORKER_SECRET is not configured.");
  return secret;
}

export async function POST(request: NextRequest) {
  let workerSecret: string;
  try {
    workerSecret = getWorkerSecret();
  } catch {
    return NextResponse.json({ error: "Worker is not configured." }, { status: 503 });
  }

  const suppliedSecret = request.headers.get("x-atlas-worker-secret");
  if (!suppliedSecret || suppliedSecret !== workerSecret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const summary = await runProductionJobWorker(10);
    return NextResponse.json({ summary }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Worker execution failed." }, { status: 500 });
  }
}
