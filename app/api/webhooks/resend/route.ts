import { NextRequest, NextResponse } from "next/server";
import {
  parseResendEmailReceivedEvent,
  verifyResendWebhook,
} from "@/lib/integrations/resend-webhook";
import { processResendInboundEmail } from "@/lib/infrastructure/supabase/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    if (rawBody.length > 256_000) {
      return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
    }

    if (!verifyResendWebhook(rawBody, request.headers)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const event = parseResendEmailReceivedEvent(JSON.parse(rawBody) as unknown);
    const result = await processResendInboundEmail(event);

    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to process Resend webhook.";
    if (message.includes("not configured")) {
      return NextResponse.json({ error: message }, { status: 503 });
    }
    return NextResponse.json({ error: "Unable to process Resend webhook." }, { status: 500 });
  }
}
