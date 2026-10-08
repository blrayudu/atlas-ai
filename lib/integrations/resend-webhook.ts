import { createHmac, timingSafeEqual } from "node:crypto";

export type ResendEmailReceivedEvent = {
  type: "email.received";
  created_at?: string;
  data: {
    email_id: string;
    from: string;
    to: string[];
    subject?: string;
    message_id?: string;
  };
};

function getSigningSecret() {
  const secret = process.env.RESEND_WEBHOOK_SIGNING_SECRET?.trim();
  if (!secret) throw new Error("Resend webhook signing secret is not configured.");
  return secret;
}

export function verifyResendWebhook(payload: string, headers: Headers) {
  const secret = getSigningSecret();
  const svixId = headers.get("svix-id");
  const svixTimestamp = headers.get("svix-timestamp");
  const svixSignature = headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) return false;

  const timestamp = Number(svixTimestamp);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const secretBytes = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const signedContent = `${svixId}.${svixTimestamp}.${payload}`;
  const expected = createHmac("sha256", secretBytes).update(signedContent).digest("base64");

  return svixSignature.split(" ").some((signature) => {
    const [version, value] = signature.split(",", 2);
    if (version !== "v1" || !value) return false;
    const actualBytes = Buffer.from(value, "base64");
    const expectedBytes = Buffer.from(expected, "base64");
    return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
  });
}

export function parseResendEmailReceivedEvent(value: unknown): ResendEmailReceivedEvent {
  if (!value || typeof value !== "object") throw new Error("Invalid Resend webhook payload.");
  const event = value as Partial<ResendEmailReceivedEvent>;
  if (event.type !== "email.received" || !event.data?.email_id || !event.data.from || !Array.isArray(event.data.to)) {
    throw new Error("Unsupported or malformed Resend email.received event.");
  }
  return event as ResendEmailReceivedEvent;
}
