/**
 * Deterministic, provider-independent receptionist engine.
 *
 * This is the default AI behaviour for Atlas: it needs no API key, makes no
 * network calls and never invents prices, availability or policies. It only
 * states facts present in the supplied business settings and extracts lead
 * fields (name, contact, service, preferred time) with explicit rules.
 * An optional paid/free LLM provider (e.g. Gemini) may replace it only when
 * its key is configured; see provider.ts.
 */

export function resolveAIProviderKind(env = {}) {
  const explicit = typeof env.ATLAS_AI_PROVIDER === "string"
    ? env.ATLAS_AI_PROVIDER.trim().toLowerCase()
    : "";
  if (explicit === "deterministic") return "deterministic";
  if (explicit === "gemini") {
    return env.GEMINI_API_KEY ? "gemini" : "deterministic";
  }
  return env.GEMINI_API_KEY ? "gemini" : "deterministic";
}

const hasContact = (value = "") => /@|\+?\d[\d\s().-]{6,}/.test(value);

function detectContact(message) {
  const email = message.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0];
  if (email) return email;
  const phone = message.match(/\+?\d[\d\s().-]{7,}\d/)?.[0]?.trim();
  return phone && phone.replace(/\D/g, "").length >= 8 ? phone : undefined;
}

function detectName(message) {
  const match = message.match(
    /(?:i am|i'm|my name is|this is)\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)(?=\s*(?:,|\.|;|\b(?:and|i|my|you|please|need|want)\b|$))/i,
  );
  return match?.[1]?.trim().replace(/\s+/g, " ");
}

function detectService(message, services) {
  const text = message.toLowerCase();
  let best;
  let bestScore = 0;
  for (const service of services ?? []) {
    if (typeof service !== "string" || !service.trim()) continue;
    const words = service.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const score = words.filter((word) => text.includes(word)).length;
    if (score > bestScore) {
      bestScore = score;
      best = service;
    }
  }
  return bestScore > 0 ? best : undefined;
}

function detectPreferredTime(message) {
  const text = message.toLowerCase();
  for (const token of ["morning", "afternoon", "evening", "tomorrow", "today", "next week"]) {
    if (text.includes(token)) return token[0].toUpperCase() + token.slice(1);
  }
  return undefined;
}

function formatHours(hours) {
  if (!hours || typeof hours !== "object") return "";
  const entries = Object.entries(hours).filter(([, v]) => typeof v === "string" && v.trim());
  if (!entries.length) return "";
  return entries.map(([day, value]) => `${day}: ${value}`).join("; ");
}

/**
 * @param {{message: string, lead?: object, business?: object}} input
 * @returns {{reply: string, lead: object, readyToCapture: boolean}}
 */
export function runDeterministicReceptionist(input) {
  const message = typeof input?.message === "string" ? input.message.trim() : "";
  const lower = message.toLowerCase();
  const business = input?.business ?? {};
  const businessName = business.businessName || "our business";
  const services = Array.isArray(business.qualificationServices)
    ? business.qualificationServices.filter((s) => typeof s === "string" && s.trim())
    : [];

  const lead = { ...(input?.lead ?? {}) };
  const name = detectName(message);
  const contact = detectContact(message);
  const service = detectService(message, services);
  const preferredTime = detectPreferredTime(message);
  if (name) lead.name = name;
  if (contact) lead.contact = contact;
  if (service) lead.service = service;
  if (preferredTime) lead.preferredTime = preferredTime;

  const done = (reply, readyToCapture = false) => ({ reply, lead, readyToCapture });

  if (/\b(price|cost|how much|charges?|fees?)\b/.test(lower)) {
    return done(
      `I can't quote an exact price here — ${businessName} confirms pricing after understanding what you need, so nothing is guessed. If you share what you're looking for, I can prepare your enquiry for a confirmed quote.`,
    );
  }

  if (/\b(hours?|open|timing|when are you)\b/.test(lower)) {
    const hours = formatHours(business.hours);
    return done(
      hours
        ? `Our hours are ${hours}. Would you like me to prepare an enquiry for a preferred time?`
        : `I don't have confirmed opening hours to share. If you leave your contact details, ${businessName} can confirm directly.`,
    );
  }

  if (/\b(where|location|address|located)\b/.test(lower)) {
    return done(
      business.location
        ? `We're located at ${business.location}. Would you like me to prepare an enquiry?`
        : `I don't have a confirmed address to share. If you leave your contact details, ${businessName} can share directions directly.`,
    );
  }

  if (!lead.service) {
    return done(
      services.length
        ? `Absolutely — I can help with ${services.join(", ")}. What would you like help with?`
        : `Absolutely. What would you like help with at ${businessName}?`,
    );
  }
  if (!lead.name) {
    return done(`Got it — ${lead.service}. May I have your name so I can prepare your enquiry?`);
  }
  if (!lead.contact || !hasContact(lead.contact)) {
    return done(`Thanks, ${lead.name}. What is the best phone number or email to reach you on?`);
  }
  if (!lead.preferredTime) {
    return done(
      `Thanks, ${lead.name}. When would you prefer — morning, afternoon, or evening? ${businessName} will confirm the exact time; I can't promise availability here.`,
    );
  }
  return done(
    `Perfect, ${lead.name}. I've noted ${lead.service} (${lead.preferredTime}) and your contact ${lead.contact}. ${businessName} will confirm the details with you directly.`,
    true,
  );
}
