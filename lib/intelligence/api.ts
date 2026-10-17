import type { RevenueIntelligenceSnapshot } from "./types";

export type RevenueIntelligenceResponse = {
  snapshot: RevenueIntelligenceSnapshot;
};

export async function getProductionRevenueIntelligence(): Promise<RevenueIntelligenceSnapshot> {
  const response = await fetch("/api/intelligence/revenue", {
    credentials: "include",
    cache: "no-store",
  });

  const payload = (await response.json()) as RevenueIntelligenceResponse | { error?: string };
  if (!response.ok) {
    throw new Error(
      payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : "Unable to load revenue intelligence.",
    );
  }

  return (payload as RevenueIntelligenceResponse).snapshot;
}
