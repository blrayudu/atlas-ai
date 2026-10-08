import { NextRequest, NextResponse } from "next/server";
import { buildReceptionistInput, generateReceptionistResponse } from "@/lib/application/ai-receptionist";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/settings/types";
import type { AIMessage } from "@/lib/ai/types";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const requestLog = new Map<string, number[]>();

function isRateLimited(key: string) {
  const now = Date.now();
  const recent = (requestLog.get(key) || []).filter((timestamp) => now - timestamp < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    requestLog.set(key, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(key, recent);
  return false;
}

export async function POST(request: NextRequest) {
  const rateLimitKey = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
  if (isRateLimited(rateLimitKey)) {
    return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  try {
    const body = (await request.json()) as {
      message?: string;
      history?: AIMessage[];
      lead?: Record<string, string>;
      business?: typeof DEFAULT_BUSINESS_SETTINGS;
    };

    const message = body.message?.trim();
    if (!message || message.length > 2000) {
      return NextResponse.json({ error: "Message must be between 1 and 2000 characters." }, { status: 400 });
    }

    const history = Array.isArray(body.history)
      ? body.history.filter((item): item is AIMessage =>
          Boolean(item) &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string",
        ).slice(-20)
      : [];

    const business = body.business || DEFAULT_BUSINESS_SETTINGS;
    const result = await generateReceptionistResponse(
      buildReceptionistInput({ message, history, lead: body.lead, business }),
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Unable to process the receptionist request." }, { status: 500 });
  }
}
