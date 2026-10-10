import type {
  AttributionModel,
  AttributionRecord,
  RevenueEvent,
  RevenueTouchpoint,
} from "./types";

export const REVENUE_ATTRIBUTION_WINDOW_DAYS = 90;

function toTimestamp(value: string) {
  return new Date(value).getTime();
}

function withinWindow(touchpoint: RevenueTouchpoint, revenueEvent: RevenueEvent) {
  const delta = toTimestamp(revenueEvent.occurredAt) - toTimestamp(touchpoint.occurredAt);
  return delta >= 0 && delta <= REVENUE_ATTRIBUTION_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

export function selectTouchpoints(
  revenueEvent: RevenueEvent,
  touchpoints: RevenueTouchpoint[],
): RevenueTouchpoint[] {
  return touchpoints
    .filter((touchpoint) => touchpoint.businessId === revenueEvent.businessId)
    .filter((touchpoint) => touchpoint.opportunityId === revenueEvent.opportunityId || touchpoint.leadId === revenueEvent.leadId)
    .filter((touchpoint) => withinWindow(touchpoint, revenueEvent))
    .sort((a, b) => toTimestamp(a.occurredAt) - toTimestamp(b.occurredAt));
}

export function attributeRevenue(
  revenueEvent: RevenueEvent,
  touchpoints: RevenueTouchpoint[],
  model: AttributionModel,
  now = new Date().toISOString(),
): AttributionRecord[] {
  const amount = Math.max(0, revenueEvent.amount ?? 0);
  if (amount === 0) return [];

  const candidates = selectTouchpoints(revenueEvent, touchpoints);
  if (candidates.length === 0) return [];

  const selected = model === "FIRST_TOUCH" ? [candidates[0]] : model === "LAST_TOUCH" ? [candidates[candidates.length - 1]] : candidates;
  const share = 1 / selected.length;

  return selected.map((touchpoint) => ({
    id: `attribution-${revenueEvent.id}-${model}-${touchpoint.eventId}`,
    businessId: revenueEvent.businessId,
    revenueEventId: revenueEvent.id,
    opportunityId: revenueEvent.opportunityId,
    leadId: revenueEvent.leadId,
    model,
    touchpointEventId: touchpoint.eventId,
    attributedAmount: Number((amount * share).toFixed(2)),
    share,
    reason:
      model === "FIRST_TOUCH"
        ? "First eligible touchpoint in the attribution window."
        : model === "LAST_TOUCH"
          ? "Last eligible touchpoint before the revenue event."
          : "Revenue split equally across eligible touchpoints.",
    createdAt: now,
  }));
}

export function buildRevenueSummary(
  businessId: string,
  events: RevenueEvent[],
  attribution: AttributionRecord[],
  model: AttributionModel,
): import("./types").RevenueSummary {
  const businessEvents = events.filter((event) => event.businessId === businessId);
  const grossRevenue = businessEvents
    .filter((event) => event.type === "REVENUE_REALIZED")
    .reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
  const refunds = businessEvents
    .filter((event) => event.type === "REFUND")
    .reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
  const attributedRevenue = attribution
    .filter((record) => record.businessId === businessId && record.model === model)
    .reduce((sum, record) => sum + record.attributedAmount, 0);

  return {
    businessId,
    model,
    grossRevenue,
    refunds,
    netRevenue: Math.max(0, grossRevenue - refunds),
    attributedRevenue,
    convertedCustomers: businessEvents.filter((event) => event.type === "CUSTOMER_CONVERTED").length,
    bookedAppointments: businessEvents.filter((event) => event.type === "APPOINTMENT_BOOKED").length,
    opportunities: businessEvents.filter((event) => event.type === "OPPORTUNITY_CREATED").length,
    leads: businessEvents.filter((event) => event.type === "LEAD_CREATED").length,
    followUps: businessEvents.filter((event) => event.type === "FOLLOW_UP_EXECUTED").length,
  };
}