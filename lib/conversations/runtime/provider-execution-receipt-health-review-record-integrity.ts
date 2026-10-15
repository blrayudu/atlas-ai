import type { ConversationProviderExecutionReceiptHealthReviewRecord } from "./provider-execution-receipt-health-review-record";
import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrity = {
  businessId: string;
  found: boolean;
  valid: boolean;
  reasons: string[];
};

export function analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrity(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrity {
  const record = store.get(businessId);
  const reasons = record ? getRecordIntegrityIssues(record, businessId) : [];

  return {
    businessId,
    found: Boolean(record),
    valid: Boolean(record) && reasons.length === 0,
    reasons,
  };
}

function getRecordIntegrityIssues(
  record: ConversationProviderExecutionReceiptHealthReviewRecord,
  businessId: string,
): string[] {
  const reasons: string[] = [];

  if (record.businessId !== businessId) {
    reasons.push("The persisted review record businessId does not match the requested business scope.");
  }

  if (record.action !== "NO_ACTION" && record.action !== "REVIEW") {
    reasons.push("The persisted review record contains an unsupported review action.");
  }

  if (record.reviewRequired && record.action !== "REVIEW") {
    reasons.push("A review-required record must have REVIEW action.");
  }

  if (!record.reviewRequired && record.action === "REVIEW") {
    reasons.push("A REVIEW record must indicate that review is required.");
  }

  if (!Array.isArray(record.reasons)) {
    reasons.push("The persisted review record reasons must be an array.");
  }

  return reasons;
}
