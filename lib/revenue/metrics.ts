import type { AttributionRecord, RevenueEvent } from "./types";

export type RevenueMetrics = {
  grossRevenue: number;
  refunds: number;
  netRevenue: number;
  attributedRevenue: number;
  conversionRate: number;
  appointmentRate: number;
  followUpToRevenueRate: number;
  cost: number;
  roiPercent: number;
};

export function calculateRevenueMetrics(
  events: RevenueEvent[],
  attribution: AttributionRecord[],
  cost = 0,
): RevenueMetrics {
  const grossRevenue = events
    .filter((event) => event.type === "REVENUE_REALIZED")
    .reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
  const refunds = events
    .filter((event) => event.type === "REFUND")
    .reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
  const netRevenue = Math.max(0, grossRevenue - refunds);
  const attributedRevenue = attribution.reduce((sum, record) => sum + record.attributedAmount, 0);
  const opportunities = events.filter((event) => event.type === "OPPORTUNITY_CREATED").length;
  const conversions = events.filter((event) => event.type === "CUSTOMER_CONVERTED").length;
  const appointments = events.filter((event) => event.type === "APPOINTMENT_BOOKED").length;
  const followUps = events.filter((event) => event.type === "FOLLOW_UP_EXECUTED").length;

  return {
    grossRevenue,
    refunds,
    netRevenue,
    attributedRevenue,
    conversionRate: opportunities ? conversions / opportunities : 0,
    appointmentRate: opportunities ? appointments / opportunities : 0,
    followUpToRevenueRate: followUps ? events.filter((event) => event.type === "REVENUE_REALIZED" && event.followUpActionId).length / followUps : 0,
    cost: Math.max(0, cost),
    roiPercent: cost > 0 ? ((netRevenue - cost) / cost) * 100 : 0,
  };
}