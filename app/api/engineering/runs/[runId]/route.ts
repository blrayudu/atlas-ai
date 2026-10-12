import { NextResponse } from "next/server";
import { getEngineeringLiveStatus } from "@/lib/engineering/runs/status";
import { defaultEngineeringRunStore } from "@/lib/engineering/runs/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  const status = await getEngineeringLiveStatus(defaultEngineeringRunStore, runId);

  if (!status.run) {
    return NextResponse.json({ run: null, events: status.events }, { status: 404 });
  }

  return NextResponse.json(status);
}
