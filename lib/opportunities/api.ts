import type { Opportunity, OpportunityStatus } from "@/lib/opportunities/types";

export type OpportunityFilters = {
  status?: OpportunityStatus | "ALL";
  search?: string;
};

export type OpportunityApiResult = {
  opportunities: Opportunity[];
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
    throw new Error(message || "Opportunity request failed.");
  }

  return payload as T;
}

export async function listProductionOpportunities(filters: OpportunityFilters = {}): Promise<Opportunity[]> {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "ALL") params.set("status", filters.status);
  if (filters.search?.trim()) params.set("search", filters.search.trim());

  const query = params.toString();
  const result = await request<OpportunityApiResult>(`/api/opportunities${query ? `?${query}` : ""}`);
  return result.opportunities;
}

export async function createProductionOpportunity(opportunity: Opportunity): Promise<Opportunity> {
  const result = await request<{ opportunity: Opportunity }>("/api/opportunities", {
    method: "POST",
    body: JSON.stringify(opportunity),
  });
  return result.opportunity;
}

export async function updateProductionOpportunityStatus(
  id: string,
  status: OpportunityStatus,
): Promise<Opportunity> {
  const result = await request<{ opportunity: Opportunity }>("/api/opportunities", {
    method: "PATCH",
    body: JSON.stringify({ id, status }),
  });
  return result.opportunity;
}
