import type { RevenueEvent } from "./types";

type RevenueEventsResponse = { events: RevenueEvent[] };

type ProductionCustomer = {
  id: string;
  name: string | null;
  status: "ACTIVE" | "INACTIVE" | "LOST";
  converted_at: string;
  lead_id: string | null;
  opportunity_id: string | null;
};

type RevenueCustomersResponse = { customers: ProductionCustomer[] };

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T | { error?: string };
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
      ? payload.error
      : "Unable to load revenue data.";
    throw new Error(message);
  }
  return payload as T;
}

export async function listProductionRevenueEvents(): Promise<RevenueEvent[]> {
  const response = await fetch("/api/revenue/events", {
    credentials: "include",
    cache: "no-store",
  });
  const payload = await readJson<RevenueEventsResponse>(response);
  return payload.events;
}

export async function listProductionRevenueCustomers(): Promise<ProductionCustomer[]> {
  const response = await fetch("/api/revenue/customers", {
    credentials: "include",
    cache: "no-store",
  });
  const payload = await readJson<RevenueCustomersResponse>(response);
  return payload.customers;
}
