import type { RevenueEvent } from "@/lib/revenue";
import type {
  ExperimentAssignment,
  OptimizationAnalysis,
  OptimizationExperiment,
  OptimizationRecommendation,
  VariantResult,
} from "./types";

function ratio(numerator: number, denominator: number) {
  return denominator > 0 ? numerator / denominator : 0;
}

function revenuePerSubject(revenue: number, sampleSize: number) {
  return sampleSize > 0 ? revenue / sampleSize : 0;
}

export function assignVariant(experiment: OptimizationExperiment, subjectId: string): string {
  if (experiment.variants.length === 0) throw new Error("Optimization experiment requires at least one variant.");
  const totalWeight = experiment.variants.reduce((sum, variant) => sum + Math.max(0, variant.weight), 0);
  if (totalWeight <= 0) return experiment.variants[0].id;

  let hash = 0;
  for (let index = 0; index < subjectId.length; index += 1) {
    hash = (hash * 31 + subjectId.charCodeAt(index)) >>> 0;
  }
  const point = (hash / 0xffffffff) * totalWeight;

  let cursor = 0;
  for (const variant of experiment.variants) {
    cursor += Math.max(0, variant.weight);
    if (point < cursor) return variant.id;
  }
  return experiment.variants[experiment.variants.length - 1].id;
}

export function createAssignment(experiment: OptimizationExperiment, subjectId: string, assignedAt = new Date().toISOString()): ExperimentAssignment {
  return {
    experimentId: experiment.id,
    businessId: experiment.businessId,
    subjectId,
    variantId: assignVariant(experiment, subjectId),
    assignedAt,
  };
}

function buildVariantResults(
  experiment: OptimizationExperiment,
  assignments: ExperimentAssignment[],
  events: RevenueEvent[],
): VariantResult[] {
  return experiment.variants.map((variant) => {
    const subjects = new Set(assignments.filter((item) => item.variantId === variant.id).map((item) => item.subjectId));
    const subjectEvents = events.filter((event) => event.businessId === experiment.businessId && event.opportunityId && subjects.has(event.opportunityId));
    const conversions = new Set(subjectEvents.filter((event) => event.type === "CUSTOMER_CONVERTED").map((event) => event.customerId ?? event.opportunityId)).size;
    const revenue = subjectEvents.filter((event) => event.type === "REVENUE_REALIZED").reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
    return {
      variantId: variant.id,
      sampleSize: subjects.size,
      conversions,
      revenue,
      revenuePerSubject: revenuePerSubject(revenue, subjects.size),
      conversionRate: ratio(conversions, subjects.size),
    };
  });
}

export function analyzeExperiment(
  experiment: OptimizationExperiment,
  assignments: ExperimentAssignment[],
  events: RevenueEvent[],
  now = new Date().toISOString(),
): OptimizationAnalysis {
  if (experiment.variants.length < 2) throw new Error("Optimization experiment requires at least two variants.");

  const controlVariantId = experiment.variants[0].id;
  const variants = buildVariantResults(experiment, assignments, events);
  const control = variants.find((variant) => variant.variantId === controlVariantId)!;
  const eligible = variants.filter((variant) => variant.sampleSize >= experiment.minimumSampleSize);
  const ranked = [...eligible].sort((a, b) => {
    if (experiment.primaryMetric === "CUSTOMER_CONVERSION") return b.conversionRate - a.conversionRate;
    return b.revenuePerSubject - a.revenuePerSubject;
  });
  const winner = ranked[0] && ranked[0].variantId !== controlVariantId ? ranked[0] : undefined;
  const winnerMetric = winner
    ? experiment.primaryMetric === "CUSTOMER_CONVERSION"
      ? winner.conversionRate
      : winner.revenuePerSubject
    : 0;
  const controlMetric = experiment.primaryMetric === "CUSTOMER_CONVERSION" ? control.conversionRate : control.revenuePerSubject;
  const lift = winner && controlMetric > 0 ? (winnerMetric - controlMetric) / controlMetric : undefined;
  const enoughData = eligible.length >= 2;
  const meetsLift = lift !== undefined && lift >= experiment.minimumLift;

  let outcome: OptimizationAnalysis["recommendation"]["outcome"] = "INSUFFICIENT_DATA";
  let severity: OptimizationRecommendation["severity"] = "INFO";
  let title = "Collect more experiment data";
  let reason = `At least ${experiment.minimumSampleSize} subjects per compared variant are required.`;
  let expectedImpact = "Avoid premature optimization decisions while the sample is still small.";
  let confidence = 0.55;

  if (experiment.status === "STOPPED") {
    outcome = "STOP_EXPERIMENT";
    severity = "WARNING";
    title = "Experiment is stopped";
    reason = "The experiment lifecycle is explicitly stopped and should not receive new assignments.";
    expectedImpact = "Prevent additional exposure to a stopped optimization policy.";
    confidence = 0.99;
  } else if (enoughData && winner && meetsLift) {
    outcome = "PROMOTE_VARIANT";
    severity = "OPPORTUNITY";
    title = `Variant ${winner.variantId} is outperforming control`;
    reason = `${experiment.primaryMetric} shows a ${(lift! * 100).toFixed(1)}% lift versus control after meeting the minimum sample guardrail.`;
    expectedImpact = "Promote the winning variant only after explicit business review.";
    confidence = Math.min(0.98, 0.7 + Math.min(0.25, eligible.reduce((sum, item) => sum + item.sampleSize, 0) / 1000));
  } else if (enoughData && !winner) {
    outcome = "CONTINUE";
    severity = "INFO";
    title = "No variant has cleared the promotion guardrail";
    reason = "Available variants do not currently beat control by the required minimum lift.";
    expectedImpact = "Continue the bounded experiment rather than changing production policy.";
    confidence = 0.78;
  }

  return {
    experimentId: experiment.id,
    businessId: experiment.businessId,
    generatedAt: now,
    controlVariantId,
    variants,
    winnerVariantId: winner?.variantId,
    winnerLift: lift,
    recommendation: {
      id: `opt-${experiment.id}-${outcome.toLowerCase()}`,
      experimentId: experiment.id,
      businessId: experiment.businessId,
      outcome,
      severity,
      title,
      reason,
      expectedImpact,
      confidence,
      recommendedVariantId: outcome === "PROMOTE_VARIANT" ? winner?.variantId : undefined,
      createdAt: now,
    },
  };
}