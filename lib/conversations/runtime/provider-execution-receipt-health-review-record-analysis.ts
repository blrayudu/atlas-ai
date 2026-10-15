import type { ConversationProviderExecutionReceiptHealthReviewRecord } from "./provider-execution-receipt-health-review-record";

export type ConversationProviderExecutionReceiptHealthReviewRecordAnalysis = {
  businessId: string;
  reviewRequired: boolean;
  action: ConversationProviderExecutionReceiptHealthReviewRecord["action"];
  reasons: string[];
};

export function analyzeConversationProviderExecutionReceiptHealthReviewRecord(
  record: ConversationProviderExecutionReceiptHealthReviewRecord,
): ConversationProviderExecutionReceiptHealthReviewRecordAnalysis {
  return {
    businessId: record.businessId,
    reviewRequired: record.reviewRequired,
    action: record.action,
    reasons: [...record.reasons],
  };
}
