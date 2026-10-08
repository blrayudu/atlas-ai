import type { Lead } from "./types";

export const LEADS_STORAGE_KEY = "atlas-leads";

export function getLeads(): Lead[] {
  if (typeof window === "undefined") return [];

  try {
    const value = window.localStorage.getItem(LEADS_STORAGE_KEY);
    if (!value) return [];
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? (parsed as Lead[]) : [];
  } catch {
    return [];
  }
}

export function saveLead(lead: Lead): Lead[] {
  const leads = getLeads().filter((item) => item.id !== lead.id);
  const next = [lead, ...leads];
  window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function updateLead(lead: Lead): Lead[] {
  return saveLead(lead);
}

export function getLead(id: string): Lead | undefined {
  return getLeads().find((lead) => lead.id === id);
}
