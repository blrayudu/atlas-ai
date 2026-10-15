import type { ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit } from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditAnalysis = {
  businessId: string | null;
  valid: boolean;
  issues: string[];
  audit: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit | null;
};

export function analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit(
  value: unknown,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditAnalysis {
  const issues: string[] = [];

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      businessId: null,
      valid: false,
      issues: ["Audit must be an object."],
      audit: null,
    };
  }

  const candidate = value as Record<string, unknown>;
  const businessId =
    typeof candidate.businessId === "string" && candidate.businessId.trim().length > 0
      ? candidate.businessId
      : null;
  const outcome = candidate.outcome;
  const nextAction = candidate.nextAction;
  const disposition = candidate.disposition;
  const reasons = candidate.reasons;

  if (businessId === null) {
    issues.push("Audit businessId must be a non-empty string.");
  }

  if (outcome !== "CLEAR" && outcome !== "REVIEW_REQUIRED") {
    issues.push("Audit outcome must be CLEAR or REVIEW_REQUIRED.");
  }

  if (nextAction !== "NO_ACTION" && nextAction !== "REVIEW") {
    issues.push("Audit nextAction must be NO_ACTION or REVIEW.");
  }

  if (disposition !== "CLEAR" && disposition !== "REVIEW_REQUIRED") {
    issues.push("Audit disposition must be CLEAR or REVIEW_REQUIRED.");
  }

  if (!Array.isArray(reasons) || !reasons.every((reason) => typeof reason === "string")) {
    issues.push("Audit reasons must be an array of strings.");
  }

  if (
    (outcome === "CLEAR" && nextAction !== "NO_ACTION") ||
    (outcome === "REVIEW_REQUIRED" && nextAction !== "REVIEW")
  ) {
    issues.push("Audit outcome must agree with its nextAction.");
  }

  if (
    (outcome === "CLEAR" && disposition !== "CLEAR") ||
    (outcome === "REVIEW_REQUIRED" && disposition !== "REVIEW_REQUIRED")
  ) {
    issues.push("Audit outcome must agree with its disposition.");
  }

  if (issues.length > 0 || businessId === null) {
    return {
      businessId,
      valid: false,
      issues,
      audit: null,
    };
  }

  return {
    businessId,
    valid: true,
    issues: [],
    audit: {
      businessId,
      outcome: outcome as "CLEAR" | "REVIEW_REQUIRED",
      nextAction: nextAction as "NO_ACTION" | "REVIEW",
      disposition: disposition as "CLEAR" | "REVIEW_REQUIRED",
      reasons: [...(reasons as string[])],
    },
  };
}
