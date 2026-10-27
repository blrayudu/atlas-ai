import type { Opportunity, OpportunitySignalType } from "./types";

export const QUALIFICATION_THRESHOLDS = {
  minimumScore: 70,
  serviceRelevance: 60,
  customerFit: 60,
  buyingIntent: 50,
  identityConfidence: 50,
} as const;

export type QualificationCriterion = {
  key: string;
  label: string;
  passed: boolean;
  required: boolean;
  actual?: number;
  threshold?: number;
  reason: string;
};

export type QualificationResult = {
  leadReady: boolean;
  state: "READY" | "NEEDS_REVIEW" | "BLOCKED";
  score: number;
  criteria: QualificationCriterion[];
  summary: string;
};

function signalScore(opportunity: Opportunity, type: OpportunitySignalType): number | undefined {
  return opportunity.signals.find((signal) => signal.type === type)?.score;
}

function thresholdCriterion(
  opportunity: Opportunity,
  key: string,
  label: string,
  type: OpportunitySignalType,
  threshold: number,
): QualificationCriterion {
  const actual = signalScore(opportunity, type);
  const passed = actual !== undefined && actual >= threshold;
  return {
    key,
    label,
    passed,
    required: true,
    actual,
    threshold,
    reason:
      actual === undefined
        ? `${label} evidence is missing.`
        : passed
          ? `${label} is ${actual}, meeting the ${threshold} threshold.`
          : `${label} is ${actual}, below the ${threshold} threshold.`,
  };
}

export function qualifyOpportunity(opportunity: Opportunity): QualificationResult {
  const criteria: QualificationCriterion[] = [
    {
      key: "overall-score",
      label: "Overall opportunity score",
      passed: opportunity.score >= QUALIFICATION_THRESHOLDS.minimumScore,
      required: true,
      actual: opportunity.score,
      threshold: QUALIFICATION_THRESHOLDS.minimumScore,
      reason:
        opportunity.score >= QUALIFICATION_THRESHOLDS.minimumScore
          ? `Overall score is ${opportunity.score}, meeting the ${QUALIFICATION_THRESHOLDS.minimumScore} threshold.`
          : `Overall score is ${opportunity.score}, below the ${QUALIFICATION_THRESHOLDS.minimumScore} threshold.`,
    },
    thresholdCriterion(
      opportunity,
      "service-relevance",
      "Service relevance",
      "SERVICE_RELEVANCE",
      QUALIFICATION_THRESHOLDS.serviceRelevance,
    ),
    thresholdCriterion(
      opportunity,
      "customer-fit",
      "Customer fit",
      "CUSTOMER_FIT",
      QUALIFICATION_THRESHOLDS.customerFit,
    ),
    thresholdCriterion(
      opportunity,
      "buying-intent",
      "Buying intent",
      "BUYING_INTENT",
      QUALIFICATION_THRESHOLDS.buyingIntent,
    ),
    thresholdCriterion(
      opportunity,
      "identity-confidence",
      "Identity confidence",
      "IDENTITY_CONFIDENCE",
      QUALIFICATION_THRESHOLDS.identityConfidence,
    ),
    {
      key: "contactability",
      label: "Contactability",
      passed: opportunity.contactability === "CONTACTABLE",
      required: true,
      reason:
        opportunity.contactability === "CONTACTABLE"
          ? "The opportunity is explicitly contactable."
          : `Contactability is ${opportunity.contactability.toLowerCase().replaceAll("_", " ")}.`,
    },
    {
      key: "evidence",
      label: "Supporting evidence",
      passed: opportunity.evidence.length > 0,
      required: true,
      reason:
        opportunity.evidence.length > 0
          ? `${opportunity.evidence.length} supporting evidence item${opportunity.evidence.length === 1 ? "" : "s"} is available.`
          : "No supporting evidence is attached.",
    },
  ];

  const blockedStatuses = new Set(["DUPLICATE", "INVALID", "DO_NOT_CONTACT", "LOST", "CONVERTED"]);
  if (blockedStatuses.has(opportunity.status)) {
    return {
      leadReady: false,
      state: "BLOCKED",
      score: opportunity.score,
      criteria,
      summary: `Qualification is blocked because the opportunity is ${opportunity.status.toLowerCase().replaceAll("_", " ")}.`,
    };
  }

  const failed = criteria.filter((criterion) => !criterion.passed && criterion.required);
  const leadReady = failed.length === 0;

  return {
    leadReady,
    state: leadReady ? "READY" : "NEEDS_REVIEW",
    score: opportunity.score,
    criteria,
    summary: leadReady
      ? "This opportunity meets the current lead-readiness policy."
      : `${failed.length} qualification requirement${failed.length === 1 ? "" : "s"} still need${failed.length === 1 ? "s" : ""} review.`,
  };
}
