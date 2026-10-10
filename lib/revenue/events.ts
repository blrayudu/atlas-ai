import type { RevenueEvent, RevenueEventType } from "./types";

export type RevenueEventInput = Omit<RevenueEvent, "id" | "occurredAt"> & {
  id?: string;
  occurredAt?: string;
};

export function createRevenueEvent(input: RevenueEventInput): RevenueEvent {
  const occurredAt = input.occurredAt ?? new Date().toISOString();
  return {
    ...input,
    id: input.id ?? `revenue-event-${input.businessId}-${input.type}-${Date.now()}`,
    occurredAt,
  };
}

export function isRevenueOutcome(event: RevenueEvent): boolean {
  return event.type === "REVENUE_REALIZED" || event.type === "REFUND";
}

export function isAttributionTouchpoint(event: RevenueEvent): boolean {
  const touchpointTypes: RevenueEventType[] = [
    "OPPORTUNITY_CREATED",
    "LEAD_CREATED",
    "FOLLOW_UP_EXECUTED",
    "APPOINTMENT_BOOKED",
    "CUSTOMER_CONVERTED",
  ];
  return touchpointTypes.includes(event.type);
}