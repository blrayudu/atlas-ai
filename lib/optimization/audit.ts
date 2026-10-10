export type OptimizationAuditEvent = {
  id: string;
  businessId: string;
  experimentId: string;
  action: "EXPERIMENT_CREATED" | "ASSIGNMENT_CREATED" | "ANALYSIS_GENERATED" | "RECOMMENDATION_REVIEWED" | "RECOMMENDATION_APPROVED" | "RECOMMENDATION_REJECTED";
  occurredAt: string;
  reason?: string;
};

export type OptimizationDecision = {
  id: string;
  businessId: string;
  experimentId: string;
  recommendationId: string;
  decision: "APPROVED" | "REJECTED";
  decidedBy: string;
  decidedAt: string;
  reason?: string;
};

const KEY = "atlas-optimization-audit";
const DECISIONS_KEY = "atlas-optimization-decisions";

function read(): OptimizationAuditEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(KEY);
    return value ? (JSON.parse(value) as OptimizationAuditEvent[]) : [];
  } catch {
    return [];
  }
}

function readDecisions(): OptimizationDecision[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(DECISIONS_KEY);
    return value ? (JSON.parse(value) as OptimizationDecision[]) : [];
  } catch {
    return [];
  }
}

export function recordOptimizationAudit(event: OptimizationAuditEvent) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify([...read(), event]));
  return event;
}

export function listOptimizationAudit(businessId: string) {
  return read().filter((event) => event.businessId === businessId);
}

export function getOptimizationDecision(recommendationId: string, businessId: string) {
  return readDecisions()
    .filter((decision) => decision.businessId === businessId && decision.recommendationId === recommendationId)
    .sort((a, b) => b.decidedAt.localeCompare(a.decidedAt))[0];
}

export function decideOptimizationRecommendation(
  analysis: { experimentId: string; businessId: string; recommendation: { id: string; outcome: string } },
  decision: "APPROVED" | "REJECTED",
  decidedBy: string,
  reason?: string,
) {
  if (decision === "APPROVED" && analysis.recommendation.outcome !== "PROMOTE_VARIANT") {
    throw new Error("Only a promotion recommendation can be approved.");
  }

  const next: OptimizationDecision = {
    id: `decision-${analysis.recommendation.id}-${decision.toLowerCase()}-${Date.now()}`,
    businessId: analysis.businessId,
    experimentId: analysis.experimentId,
    recommendationId: analysis.recommendation.id,
    decision,
    decidedBy,
    decidedAt: new Date().toISOString(),
    reason,
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(DECISIONS_KEY, JSON.stringify([...readDecisions(), next]));
  }

  recordOptimizationAudit({
    id: `audit-${next.id}`,
    businessId: next.businessId,
    experimentId: next.experimentId,
    action: decision === "APPROVED" ? "RECOMMENDATION_APPROVED" : "RECOMMENDATION_REJECTED",
    occurredAt: next.decidedAt,
    reason,
  });

  return next;
}
