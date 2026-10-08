import { bookAppointment } from "@/lib/application/integrations";

const MAX_BODY_BYTES = 8_192;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Request is too large." }, { status: 413 });
  }

  try {
    const input = await request.json();
    if (!input || typeof input !== "object") {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const required = ["businessId", "leadId", "name", "contact", "service", "preferredTime", "timezone"];
    if (required.some((key) => typeof input[key] !== "string" || !input[key].trim())) {
      return Response.json({ error: "Missing appointment information." }, { status: 400 });
    }

    const result = await bookAppointment(input);
    return Response.json(result);
  } catch {
    return Response.json({ error: "Unable to create appointment." }, { status: 500 });
  }
}
