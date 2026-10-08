import { createHmac, timingSafeEqual } from "node:crypto";

export type WhatsAppInboundMessage = {
  id: string;
  from: string;
  text: string;
  phoneNumberId: string;
  timestamp?: string;
};

export function getWhatsAppWebhookConfig() {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  const businessId = process.env.WHATSAPP_BUSINESS_ID?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!verifyToken || !appSecret || !businessId || !phoneNumberId) {
    throw new Error("WhatsApp webhook is not configured.");
  }

  return { verifyToken, appSecret, businessId, phoneNumberId };
}

export function verifyWhatsAppSignature(rawBody: string, signature: string | null, appSecret: string) {
  if (!signature?.startsWith("sha256=")) return false;

  const expected = Buffer.from(`sha256=${createHmac("sha256", appSecret).update(rawBody).digest("hex")}`);
  const received = Buffer.from(signature);

  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function normalizeWhatsAppPhone(value: string) {
  const phone = value.replace(/\D/g, "");
  if (!phone || phone.length < 8 || phone.length > 15) {
    throw new Error("Invalid WhatsApp sender phone number.");
  }
  return phone;
}

export function parseWhatsAppInboundMessages(payload: unknown, expectedPhoneNumberId: string): WhatsAppInboundMessage[] {
  if (!payload || typeof payload !== "object") return [];

  const root = payload as { entry?: unknown[] };
  const messages: WhatsAppInboundMessage[] = [];

  for (const entry of root.entry ?? []) {
    if (!entry || typeof entry !== "object") continue;
    const changes = (entry as { changes?: unknown[] }).changes ?? [];

    for (const change of changes) {
      if (!change || typeof change !== "object") continue;
      const value = (change as { value?: unknown }).value;
      if (!value || typeof value !== "object") continue;

      const metadata = (value as { metadata?: { phone_number_id?: string } }).metadata;
      if (metadata?.phone_number_id !== expectedPhoneNumberId) continue;

      for (const message of (value as { messages?: unknown[] }).messages ?? []) {
        if (!message || typeof message !== "object") continue;
        const item = message as {
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          timestamp?: string;
        };

        if (item.type !== "text" || !item.id || !item.from || !item.text?.body?.trim()) continue;

        messages.push({
          id: item.id,
          from: normalizeWhatsAppPhone(item.from),
          text: item.text.body.trim(),
          phoneNumberId: expectedPhoneNumberId,
          timestamp: item.timestamp,
        });
      }
    }
  }

  return messages;
}
