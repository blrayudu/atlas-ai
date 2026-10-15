import type { ConversationProviderExecutionReceiptHealthReviewActionResult } from "./provider-execution-receipt-health-review-action";
import type { ConversationProviderExecutionReceiptHealthReviewSummary } from "./provider-execution-receipt-health-review-summary";

export type ConversationProviderExecutionReceiptHealthReviewAudit = {
  businessId: string;
  action: ConversationProviderExecutionReceiptHealthReviewActionResult["action"];
  reviewRequired: boolean;
  reasons: string[];
};

export function buildConversationProviderExecutionReceiptHealthReviewAudit(
  action: ConversationProviderExecutionReceiptHealthReviewActionResult,
): ConversationProviderExecutionReceiptHealthReviewAudit {
  const review: ConversationProviderExecutionReceiptHealthReviewSummary =
    action.review;

  return {
    businessId: action.businessId,
    action: action.action,
    reviewRequired: review.reviewRequired,
    reasons: [...action.reasons],
  };
}
