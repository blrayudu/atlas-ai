import type { Lead } from "./types";

export function getLeadPriority(score: number): "HIGH" | "MEDIUM" | "LOW" {
  if (score >= 80) return "HIGH";
  if (score >= 50) return "MEDIUM";
  return "LOW";
}

export function getLeadStatus(lead: Pick<Lead, "score" | "service" | "contact" | "preferredTime">): Lead["status"] {
  if (lead.score >= 80 && lead.contact && lead.service && lead.preferredTime) return "HOT";
  if (lead.score >= 60 && lead.contact) return "QUALIFIED";
  if (lead.service || lead.contact) return "QUALIFYING";
  return "NEW";
}
