import type { DemoLead } from "./types";

type EngineInput = {
  message: string;
  lead?: Partial<DemoLead>;
};

type EngineResult = {
  reply: string;
  lead: Partial<DemoLead>;
  readyToCapture: boolean;
};

const hasContact = (value = "") => /@|\+?\d[\d\s().-]{6,}/.test(value);

const detectService = (message: string) => {
  const text = message.toLowerCase();
  if (text.includes("clean") || text.includes("teeth")) return "Teeth cleaning";
  if (text.includes("whiten")) return "Teeth whitening";
  if (text.includes("implant")) return "Dental implant consultation";
  if (text.includes("braces") || text.includes("orthodont")) return "Braces consultation";
  if (text.includes("check") || text.includes("consult")) return "Dental consultation";
  return undefined;
};

const detectTime = (message: string) => {
  const text = message.toLowerCase();
  if (text.includes("morning")) return "Morning";
  if (text.includes("afternoon")) return "Afternoon";
  if (text.includes("evening")) return "Evening";
  if (text.includes("tomorrow")) return "Tomorrow";
  if (text.includes("today")) return "Today";
  return undefined;
};

const detectName = (message: string) => {
  const match = message.match(/(?:i am|i'm|my name is|this is)\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)(?=\s*(?:,|\.|;|\b(?:and|i|my|you|please|need|want)\b|$))/i);
  return match?.[1]?.trim().replace(/\s+/g, " ");
};

const detectContact = (message: string) => {
  const email = message.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0];
  if (email) return email;
  const phone = message.match(/(?:\+91\s?)?[6-9]\d{9}/)?.[0];
  return phone;
};

export function runReceptionist(input: EngineInput): EngineResult {
  const message = input.message.trim();
  const lower = message.toLowerCase();
  const lead: Partial<DemoLead> = { ...input.lead };
  const service = detectService(message);
  const preferredTime = detectTime(message);
  const name = detectName(message);
  const contact = detectContact(message);

  if (name) lead.name = name;
  if (contact) lead.contact = contact;
  if (service) lead.service = service;
  if (preferredTime) lead.preferredTime = preferredTime;

  if (lower.includes("price") || lower.includes("cost") || lower.includes("how much")) {
    return {
      reply:
        "I can help with that. Consultation pricing can vary by treatment, so the clinic confirms the exact cost after understanding what you need. Would you like a consultation?",
      lead,
      readyToCapture: false,
    };
  }

  if (lower.includes("hours") || lower.includes("open") || lower.includes("timing")) {
    return {
      reply: "The demo clinic is open Monday–Saturday, 9:00 AM–7:00 PM. I can help you find a suitable appointment time.",
      lead,
      readyToCapture: false,
    };
  }

  if (!lead.service) {
    return {
      reply:
        "Absolutely. I can help you with a consultation, cleaning, whitening, braces, or an implant consultation. What would you like help with?",
      lead,
      readyToCapture: false,
    };
  }

  if (!lead.name) {
    return {
      reply: `Got it — ${lead.service}. May I have your name so I can prepare your enquiry?`,
      lead,
      readyToCapture: false,
    };
  }

  if (!lead.contact || !hasContact(lead.contact)) {
    return {
      reply: `Thanks, ${lead.name}. What is the best phone number or email to reach you on?`,
      lead,
      readyToCapture: false,
    };
  }

  if (!lead.preferredTime) {
    return {
      reply: "Perfect. When would you prefer to come in — morning, afternoon, evening, today, or tomorrow?",
      lead,
      readyToCapture: false,
    };
  }

  return {
    reply: `Thanks, ${lead.name}. I have your ${lead.service} enquiry and your preferred time as ${lead.preferredTime}. I can create the lead now and you can simulate booking the appointment next.`,
    lead,
    readyToCapture: true,
  };
}

export function scoreDemoLead(lead: Partial<DemoLead>) {
  let score = 35;
  if (lead.name) score += 15;
  if (lead.contact) score += 20;
  if (lead.service) score += 15;
  if (lead.preferredTime) score += 15;
  return Math.min(score, 100);
}
