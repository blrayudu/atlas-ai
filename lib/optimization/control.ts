import { recordOptimizationAudit } from "./audit";
import type { OptimizationAnalysis } from "./types";

export type OptimizationDecision = "APPROVED" | "REJECTED";

export type OptimizationDecisionRecord = {
  id: string;
  businessId: string;
  experimentId: string;
  recommendationId: string;
  decision: OptimizationDecision;
  decidedAt: string;
  decidedBy: string;
  note?: string;
};

const KEY = "atlas-optimization-decisions";

function read(): OptimizationDecisionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(KEY);
    return value ? (JSON.parse(value) as OptimizationDecisionRecord[]) : [];
  } catch {
    return [];
  }
}

function write(value: OptimizationDecisionRecord[]) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(value));
}

export function decideOptimizationRecommendation(
  analysis: OptimizationAnalysis,
  decision: OptimizationDecision,
  decidedBy: string,
  note?: string,
) {
  const now = new Date().toISOString();
  const record: OptimizationDecisionRecord = {
    id: `decision-${analysis.recommendation.id}-${decision.toLowerCase()}`,
    businessId: analysis.businessId,
    experimentId: analysis.experimentId,
    recommendationId: analysis.recommendation.id,
    decision,
    decidedAt: now,
    decidedBy,
    note,
  };
  write([...read().filter((item) => item.recommendationId !== record.recommendationId), record]);
  recordOptimizationAudit({
    id: `audit-${record.id}`,
    businessId: record.businessId,
    experimentId: record.experimentId,
    action: decision === "APPROVED" ? "RECOMMENDATION_APPROVED" : "RECOMMENDATION_REJECTED",
    occurredAt: now,
    reason: note,
  });
  return record;
}

export function getOptimizationDecision(recommendationId: string, businessId: string) {
  return read().find((item) => item.recommendationId === recommendationId && item.businessId === businessId);
}
