import { NextRequest, NextResponse } from "next/server";

import { buildReceptionistInput, generateReceptionistResponse } from "@/lib/application/ai-receptionist";
import type { AIMessage } from "@/lib/ai/types";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/settings/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/security/rate-limit";

const RATE_LIMIT = { windowMs: 60_000, maxRequests: 30 };

type WidgetContext = {
  widget_allowed_origins: string[] | null;
  business_id: string;
  business_name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  timezone: string | null;
  receptionist_name: string | null;
  instructions: string | null;
  qualification_services: string[] | null;
  qualification_questions: string[] | null;
};

function originAllowed(request: NextRequest, allowedOrigins: string[]) {
  if (allowedOrigins.length === 0) return true;
  const origin = request.headers.get("origin");
  return Boolean(origin && allowedOrigins.includes(origin));
}

export async function POST(request: NextRequest) {
  const result = checkRateLimit(getClientKey(request, "widget-receptionist"), RATE_LIMIT);
  if (!result.allowed) return rateLimitResponse(result.retryAfter);

  try {
    const body = (await request.json()) as {
      widgetKey?: string;
      message?: string;
      history?: AIMessage[];
      lead?: Record<string, string>;
    };

    const widgetKey = body.widgetKey?.trim();
    const message = body.message?.trim();
    if (!widgetKey || !message || message.length > 2000) {
      return NextResponse.json({ error: "A valid widget key and message are required." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .rpc("get_widget_context", { widget_key: widgetKey })
      .maybeSingle();
    const context = data as WidgetContext | null;

    if (error || !context) {
      return NextResponse.json({ error: "Widget is not configured." }, { status: 404 });
    }

    if (!originAllowed(request, context.widget_allowed_origins || [])) {
      return NextResponse.json({ error: "This website is not allowed to use this widget." }, { status: 403 });
    }

    const history = Array.isArray(body.history)
      ? body.history
          .filter((item): item is AIMessage =>
            Boolean(item) &&
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string",
          )
          .slice(-20)
      : [];

    const business = {
      ...DEFAULT_BUSINESS_SETTINGS,
      id: context.business_id,
      businessName: context.business_name,
      industry: context.industry || DEFAULT_BUSINESS_SETTINGS.industry,
      website: context.website || DEFAULT_BUSINESS_SETTINGS.website,
      phone: context.phone || DEFAULT_BUSINESS_SETTINGS.phone,
      email: context.email || DEFAULT_BUSINESS_SETTINGS.email,
      timezone: context.timezone || DEFAULT_BUSINESS_SETTINGS.timezone,
      receptionistName: context.receptionist_name || DEFAULT_BUSINESS_SETTINGS.receptionistName,
      greeting: DEFAULT_BUSINESS_SETTINGS.greeting,
      instructions: context.instructions || DEFAULT_BUSINESS_SETTINGS.instructions,
      qualificationServices: context.qualification_services || [],
      qualificationQuestions: context.qualification_questions || [],
    };

    const response = await generateReceptionistResponse(
      buildReceptionistInput({ message, history, lead: body.lead, business }),
    );

    return NextResponse.json(response);
  } catch {
    return NextResponse.json({ error: "Unable to process the widget request." }, { status: 500 });
  }
}
