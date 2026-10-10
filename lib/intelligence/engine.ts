import type { RevenueEvent } from "@/lib/revenue";
import type {
  ChannelPerformance,
  IntelligenceFunnel,
  IntelligenceRecommendation,
  RevenueIntelligenceSnapshot,
  SourcePerformance,
} from "./types";

function ratio(numerator: number, denominator: number) {
  return denominator > 0 ? numerator / denominator : 0;
}

export function buildFunnel(events: RevenueEvent[]): IntelligenceFunnel {
  const opportunities = events.filter((e) => e.type === "OPPORTUNITY_CREATED").length;
  const leads = events.filter((e) => e.type === "LEAD_CREATED").length;
  const appointments = events.filter((e) => e.type === "APPOINTMENT_BOOKED").length;
  const customers = events.filter((e) => e.type === "CUSTOMER_CONVERTED").length;
  const revenueEvents = events.filter((e) => e.type === "REVENUE_REALIZED").length;
  return {
    opportunities,
    leads,
    appointments,
    customers,
    revenueEvents,
    conversionRate: ratio(customers, opportunities),
    appointmentRate: ratio(appointments, opportunities),
    customerRate: ratio(customers, appointments),
  };
}

export function buildChannelPerformance(events: RevenueEvent[]): ChannelPerformance[] {
  const channels = [...new Set(events.map((e) => e.channel).filter(Boolean))] as string[];
  return channels.map((channel) => {
    const touchpoints = events.filter((e) => e.channel === channel && ["FOLLOW_UP_EXECUTED", "APPOINTMENT_BOOKED"].includes(e.type)).length;
    const customers = events.filter((e) => e.channel === channel && e.type === "CUSTOMER_CONVERTED").length;
    const revenue = events.filter((e) => e.channel === channel && e.type === "REVENUE_REALIZED").reduce((sum, e) => sum + Math.max(0, e.amount ?? 0), 0);
    return { channel, touchpoints, customers, revenue, conversionRate: ratio(customers, touchpoints), revenuePerTouchpoint: touchpoints ? revenue / touchpoints : 0 };
  }).sort((a, b) => b.revenue - a.revenue);
}

export function buildSourcePerformance(events: RevenueEvent[]): SourcePerformance[] {
  const sources = [...new Set(events.map((e) => e.source).filter(Boolean))] as string[];
  return sources.map((source) => {
    const opportunities = events.filter((e) => e.source === source && e.type === "OPPORTUNITY_CREATED").length;
    const customers = events.filter((e) => e.source === source && e.type === "CUSTOMER_CONVERTED").length;
    const revenue = events.filter((e) => e.source === source && e.type === "REVENUE_REALIZED").reduce((sum, e) => sum + Math.max(0, e.amount ?? 0), 0);
    return { source, opportunities, customers, revenue, conversionRate: ratio(customers, opportunities), revenuePerOpportunity: opportunities ? revenue / opportunities : 0 };
  }).sort((a, b) => b.revenue - a.revenue);
}

export function buildRecommendations(
  businessId: string,
  funnel: IntelligenceFunnel,
  channels: ChannelPerformance[],
  sources: SourcePerformance[],
  now = new Date().toISOString(),
): IntelligenceRecommendation[] {
  const recommendations: IntelligenceRecommendation[] = [];

  if (funnel.opportunities >= 5 && funnel.leads / funnel.opportunities < 0.35) {
    recommendations.push({
      id: `intel-${businessId}-qualification`,
      businessId,
      type: "IMPROVE_QUALIFICATION",
      severity: "WARNING",
      title: "Too many opportunities are failing to become leads",
      reason: `Only ${(ratio(funnel.leads, funnel.opportunities) * 100).toFixed(1)}% of opportunities reached the lead boundary.`,
      expectedImpact: "Improve qualification precision and increase qualified lead volume.",
      confidence: 0.86,
      createdAt: now,
    });
  }

  if (funnel.leads >= 5 && funnel.appointments / funnel.leads < 0.25) {
    recommendations.push({
      id: `intel-${businessId}-appointment`,
      businessId,
      type: "FIX_FUNNEL_BOTTLENECK",
      severity: "WARNING",
      title: "Lead-to-appointment conversion is the current bottleneck",
      reason: `Only ${(ratio(funnel.appointments, funnel.leads) * 100).toFixed(1)}% of leads reached an appointment.`,
      expectedImpact: "Improve booking prompts, availability handling, and follow-up timing.",
      confidence: 0.82,
      createdAt: now,
    });
  }

  if (channels.length >= 2 && channels[0].revenuePerTouchpoint > channels[1].revenuePerTouchpoint * 1.5) {
    recommendations.push({
      id: `intel-${businessId}-channel`,
      businessId,
      type: "INCREASE_FOLLOW_UP",
      severity: "OPPORTUNITY",
      title: `Prioritize ${channels[0].channel} for qualified follow-up`,
      reason: `${channels[0].channel} generates materially more revenue per touchpoint than the next channel.`,
      expectedImpact: "Concentrate follow-up effort where revenue efficiency is strongest.",
      confidence: 0.78,
      createdAt: now,
    });
  }

  if (sources.length >= 2 && sources[0].revenuePerOpportunity > sources[1].revenuePerOpportunity * 1.5) {
    recommendations.push({
      id: `intel-${businessId}-source`,
      businessId,
      type: "PRIORITIZE_SOURCE",
      severity: "OPPORTUNITY",
      title: `Prioritize ${sources[0].source} opportunities`,
      reason: `${sources[0].source} produces materially more revenue per opportunity than the next source.`,
      expectedImpact: "Focus discovery and qualification attention on the highest-value source.",
      confidence: 0.8,
      createdAt: now,
    });
  }

  if (funnel.customers > 0 && funnel.revenueEvents === 0) {
    recommendations.push({
      id: `intel-${businessId}-revenue-tracking`,
      businessId,
      type: "PROTECT_REVENUE",
      severity: "CRITICAL",
      title: "Customer conversions are not producing recorded revenue events",
      reason: "Customers exist in the funnel but no realized-revenue events were recorded.",
      expectedImpact: "Restore revenue event capture so attribution and ROI remain trustworthy.",
      confidence: 0.95,
      createdAt: now,
    });
  }

  return recommendations;
}

export function buildRevenueIntelligence(
  businessId: string,
  events: RevenueEvent[],
  now = new Date().toISOString(),
): RevenueIntelligenceSnapshot {
  const scoped = events.filter((event) => event.businessId === businessId);
  const funnel = buildFunnel(scoped);
  const channels = buildChannelPerformance(scoped);
  const sources = buildSourcePerformance(scoped);
  return { businessId, generatedAt: now, funnel, channels, sources, recommendations: buildRecommendations(businessId, funnel, channels, sources, now) };
}