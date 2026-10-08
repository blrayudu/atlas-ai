import type { NotificationProvider, NotificationRequest } from "@/lib/integrations/types";

function getConfig() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const graphApiVersion = process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || "v23.0";

  if (!accessToken || !phoneNumberId) {
    throw new Error("WhatsApp Cloud API is not configured.");
  }

  return { accessToken, phoneNumberId, graphApiVersion };
}

function normalizeRecipient(value: string) {
  const recipient = value.replace(/\D/g, "");
  if (!recipient || recipient.length < 8 || recipient.length > 15) {
    throw new Error("WhatsApp recipient must be a valid international phone number.");
  }
  return recipient;
}

export const whatsappProvider: NotificationProvider = {
  async send(input: NotificationRequest) {
    const { accessToken, phoneNumberId, graphApiVersion } = getConfig();
    const recipient = normalizeRecipient(input.recipient);

    const response = await fetch(
      `https://graph.facebook.com/${graphApiVersion}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipient,
          type: "text",
          text: {
            preview_url: false,
            body: `${input.subject}\n\n${input.message}`.trim(),
          },
        }),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new Error(`WhatsApp Cloud API request failed (${response.status}).`);
    }

    const payload = (await response.json()) as {
      messages?: Array<{ id?: string }>;
    };
    const id = payload.messages?.[0]?.id;

    if (!id) {
      throw new Error("WhatsApp Cloud API returned no message id.");
    }

    return { id, provider: "whatsapp" };
  },
};
