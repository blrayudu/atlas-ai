import type { Opportunity, OpportunityFilters, OpportunityStatus } from "./types";

const STORAGE_KEY = "atlas-opportunities";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readAll(): Opportunity[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Opportunity[]) : [];
  } catch {
    return [];
  }
}

function writeAll(opportunities: Opportunity[]) {
  if (canUseStorage()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(opportunities));
  }
}

export function getOpportunities(businessId?: string, filters: OpportunityFilters = {}) {
  let opportunities = readAll();

  if (businessId) {
    opportunities = opportunities.filter((opportunity) => opportunity.businessId === businessId);
  }

  if (filters.status && filters.status !== "ALL") {
    opportunities = opportunities.filter((opportunity) => opportunity.status === filters.status);
  }

  const search = filters.search?.trim().toLowerCase();
  if (search) {
    opportunities = opportunities.filter((opportunity) =>
      [
        opportunity.name,
        opportunity.email,
        opportunity.phone,
        opportunity.location,
        opportunity.serviceIntent,
        opportunity.summary,
        opportunity.source.name,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(search)),
    );
  }

  return opportunities.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getOpportunity(id: string, businessId?: string) {
  return getOpportunities(businessId).find((opportunity) => opportunity.id === id) ?? null;
}

export function saveOpportunity(opportunity: Opportunity) {
  const opportunities = readAll();
  const index = opportunities.findIndex(
    (existing) => existing.id === opportunity.id && existing.businessId === opportunity.businessId,
  );

  if (index === -1) opportunities.push(opportunity);
  else opportunities[index] = opportunity;

  writeAll(opportunities);
  return opportunity;
}

export function updateOpportunityStatus(
  id: string,
  status: OpportunityStatus,
  businessId: string,
) {
  const opportunity = getOpportunity(id, businessId);
  if (!opportunity) return null;

  return saveOpportunity({
    ...opportunity,
    status,
    updatedAt: new Date().toISOString(),
  });
}

export function findDuplicateOpportunity(duplicateKey: string, businessId: string) {
  if (!duplicateKey) return null;
  return getOpportunities(businessId).find(
    (opportunity) => opportunity.duplicateKey === duplicateKey && opportunity.status !== "DUPLICATE",
  ) ?? null;
}

export function clearOpportunities() {
  if (canUseStorage()) window.localStorage.removeItem(STORAGE_KEY);
}
