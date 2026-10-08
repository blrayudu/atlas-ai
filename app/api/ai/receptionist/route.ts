import { NextRequest, NextResponse } from "next/server";
import { buildReceptionistInput, generateReceptionistResponse } from "@/lib/application/ai-receptionist";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/settings/types";
import type { AIMessage } from "@/lib/ai/types";
import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/security/rate-limit";

const RATE_LIMIT = { windowMs: 60_000, maxRequests: 30 };

export async function POST(request: NextRequest) {
  const result = checkRateLimit(getClientKey(request, "ai-receptionist"), RATE_LIMIT);
  if (!result.allowed) return rateLimitResponse(result.retryAfter);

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
    const response = await generateReceptionistResponse(
      buildReceptionistInput({ message, history, lead: body.lead, business }),
    );

    return NextResponse.json(response);
  } catch {
    return NextResponse.json({ error: "Unable to process the receptionist request." }, { status: 500 });
  }
}
