import type { Lead, LeadStatus } from "@/lib/leads/types";

type LeadFilters = {
  status?: LeadStatus | "ALL";
  search?: string;
};

async function request<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as T | { error?: string } | null;
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "error" in payload ? payload.error : undefined;
    throw new Error(message || "Lead request failed.");
  }

  return payload as T;
}

export async function listProductionLeads(filters: LeadFilters = {}): Promise<Lead[]> {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "ALL") params.set("status", filters.status);
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  const query = params.toString();
  const result = await request<{ leads: Lead[] }>(`/api/leads${query ? `?${query}` : ""}`);
  return result.leads;
}

export async function convertProductionOpportunityToLead(opportunityId: string): Promise<Lead> {
  const result = await request<{ lead: Lead }>(`/api/opportunities/${encodeURIComponent(opportunityId)}/convert`, {
    method: "POST",
  });
  return result.lead;
}
