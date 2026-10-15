import type { ConversationProviderExecutionReceiptHealthReviewAudit } from "./provider-execution-receipt-health-review-audit";

export type ConversationProviderExecutionReceiptHealthReviewRecord = {
  businessId: string;
  action: ConversationProviderExecutionReceiptHealthReviewAudit["action"];
  reviewRequired: boolean;
  reasons: string[];
};

export function createConversationProviderExecutionReceiptHealthReviewRecord(
  audit: ConversationProviderExecutionReceiptHealthReviewAudit,
): ConversationProviderExecutionReceiptHealthReviewRecord {
  return {
    businessId: audit.businessId,
    action: audit.action,
    reviewRequired: audit.reviewRequired,
    reasons: [...audit.reasons],
  };
}
