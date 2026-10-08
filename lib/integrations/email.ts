import type { NotificationProvider, NotificationRequest } from "@/lib/integrations/types";

function getConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey || !from) {
    throw new Error("Email provider is not configured.");
  }

  return { apiKey, from };
}

export const resendEmailProvider: NotificationProvider = {
  async send(input: NotificationRequest) {
    const { apiKey, from } = getConfig();
    const headers: Record<string, string> = {};

    if (input.replyToMessageId) {
      headers["In-Reply-To"] = input.replyToMessageId;
      headers.References = input.replyToMessageId;
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.recipient],
        subject: input.subject,
        text: input.message,
        ...(Object.keys(headers).length ? { headers } : {}),
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Email provider request failed (${response.status}).`);
    }

    const payload = (await response.json()) as { id?: string };
    if (!payload.id) {
      throw new Error("Email provider returned no message id.");
    }

    return { id: payload.id, provider: "email" };
  },
};
