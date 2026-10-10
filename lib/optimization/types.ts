export const OPTIMIZATION_EXPERIMENT_STATUSES = [
  "DRAFT",
  "RUNNING",
  "PAUSED",
  "COMPLETED",
  "STOPPED",
] as const;
export type OptimizationExperimentStatus = (typeof OPTIMIZATION_EXPERIMENT_STATUSES)[number];

export const OPTIMIZATION_LEVERS = [
  "FOLLOW_UP_CHANNEL",
  "FOLLOW_UP_TIMING",
  "FOLLOW_UP_SEQUENCE",
] as const;
export type OptimizationLever = (typeof OPTIMIZATION_LEVERS)[number];

export const OPTIMIZATION_OUTCOMES = [
  "CONTINUE",
  "PROMOTE_VARIANT",
  "STOP_EXPERIMENT",
  "INSUFFICIENT_DATA",
] as const;
export type OptimizationOutcome = (typeof OPTIMIZATION_OUTCOMES)[number];

export type OptimizationVariant = {
  id: string;
  experimentId: string;
  name: string;
  description: string;
  weight: number;
};

export type OptimizationExperiment = {
  id: string;
  businessId: string;
  name: string;
  description: string;
  lever: OptimizationLever;
  status: OptimizationExperimentStatus;
  primaryMetric: "CUSTOMER_CONVERSION" | "REVENUE_PER_OPPORTUNITY" | "REVENUE_PER_TOUCHPOINT";
  minimumSampleSize: number;
  minimumLift: number;
  variants: OptimizationVariant[];
  createdAt: string;
  updatedAt: string;
};

export type ExperimentAssignment = {
  experimentId: string;
  businessId: string;
  subjectId: string;
  variantId: string;
  assignedAt: string;
};

export type VariantResult = {
  variantId: string;
  sampleSize: number;
  conversions: number;
  revenue: number;
  revenuePerSubject: number;
  conversionRate: number;
};

export type OptimizationRecommendation = {
  id: string;
  experimentId: string;
  businessId: string;
  outcome: OptimizationOutcome;
  severity: "INFO" | "OPPORTUNITY" | "WARNING" | "CRITICAL";
  title: string;
  reason: string;
  expectedImpact: string;
  confidence: number;
  recommendedVariantId?: string;
  createdAt: string;
};

export type OptimizationAnalysis = {
  experimentId: string;
  businessId: string;
  generatedAt: string;
  controlVariantId: string;
  variants: VariantResult[];
  winnerVariantId?: string;
  winnerLift?: number;
  recommendation: OptimizationRecommendation;
};