import { NextRequest, NextResponse } from "next/server";
import {
  getWhatsAppWebhookConfig,
  parseWhatsAppInboundMessages,
  verifyWhatsAppSignature,
} from "@/lib/integrations/whatsapp-webhook";
import { processWhatsAppInboundMessage } from "@/lib/infrastructure/supabase/whatsapp";
import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

const RATE_LIMIT = { windowMs: 60_000, maxRequests: 60 };

export async function GET(request: NextRequest) {
  try {
    const { verifyToken } = getWhatsAppWebhookConfig();
    const mode = request.nextUrl.searchParams.get("hub.mode");
    const token = request.nextUrl.searchParams.get("hub.verify_token");
    const challenge = request.nextUrl.searchParams.get("hub.challenge");

    if (mode === "subscribe" && token === verifyToken && challenge) {
      return new NextResponse(challenge, { status: 200 });
    }

    return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
  } catch {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const result = checkRateLimit(getClientKey(request, "webhook-whatsapp"), RATE_LIMIT);
  if (!result.allowed) return rateLimitResponse(result.retryAfter);

  try {
    const { appSecret, phoneNumberId } = getWhatsAppWebhookConfig();
    const rawBody = await request.text();
    if (rawBody.length > 256_000) {
      return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
    }

    if (!verifyWhatsAppSignature(rawBody, request.headers.get("x-hub-signature-256"), appSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as unknown;
    const messages = parseWhatsAppInboundMessages(payload, phoneNumberId);

    for (const message of messages) {
      await processWhatsAppInboundMessage(message);
    }

    return NextResponse.json({ received: true, processed: messages.length });
  } catch {
    return NextResponse.json({ error: "Unable to process WhatsApp webhook." }, { status: 500 });
  }
}
