export const INTELLIGENCE_SEVERITIES = ["INFO", "OPPORTUNITY", "WARNING", "CRITICAL"] as const;
export type IntelligenceSeverity = (typeof INTELLIGENCE_SEVERITIES)[number];

export const INTELLIGENCE_RECOMMENDATION_TYPES = [
  "INCREASE_FOLLOW_UP",
  "IMPROVE_QUALIFICATION",
  "PRIORITIZE_SOURCE",
  "FIX_FUNNEL_BOTTLENECK",
  "PROTECT_REVENUE",
] as const;
export type IntelligenceRecommendationType = (typeof INTELLIGENCE_RECOMMENDATION_TYPES)[number];

export type IntelligenceFunnel = {
  opportunities: number;
  leads: number;
  appointments: number;
  customers: number;
  revenueEvents: number;
  conversionRate: number;
  appointmentRate: number;
  customerRate: number;
};

export type ChannelPerformance = {
  channel: string;
  touchpoints: number;
  customers: number;
  revenue: number;
  conversionRate: number;
  revenuePerTouchpoint: number;
};

export type SourcePerformance = {
  source: string;
  opportunities: number;
  customers: number;
  revenue: number;
  conversionRate: number;
  revenuePerOpportunity: number;
};

export type IntelligenceRecommendation = {
  id: string;
  businessId: string;
  type: IntelligenceRecommendationType;
  severity: IntelligenceSeverity;
  title: string;
  reason: string;
  expectedImpact: string;
  confidence: number;
  createdAt: string;
};

export type RevenueIntelligenceSnapshot = {
  businessId: string;
  generatedAt: string;
  funnel: IntelligenceFunnel;
  channels: ChannelPerformance[];
  sources: SourcePerformance[];
  recommendations: IntelligenceRecommendation[];
};