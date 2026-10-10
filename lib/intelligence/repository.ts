import type { RevenueIntelligenceSnapshot } from "./types";

const KEY = "atlas-revenue-intelligence";

function read(): RevenueIntelligenceSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(KEY);
    return value ? (JSON.parse(value) as RevenueIntelligenceSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveIntelligenceSnapshot(snapshot: RevenueIntelligenceSnapshot) {
  const next = [...read().filter((item) => item.businessId !== snapshot.businessId), snapshot];
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(next));
  return snapshot;
}

export function getIntelligenceSnapshot(businessId: string) {
  return read().find((item) => item.businessId === businessId);
}
