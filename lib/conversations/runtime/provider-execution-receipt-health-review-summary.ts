import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  reviewConversationProviderExecutionReceiptHealth,
  type ConversationProviderExecutionReceiptHealthReview,
} from "./provider-execution-receipt-health-review";

export type ConversationProviderExecutionReceiptHealthReviewSummary = {
  businessId: string;
  reviewRequired: boolean;
  reasons: string[];
};

export function summarizeConversationProviderExecutionReceiptHealthReview(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewSummary {
  const review: ConversationProviderExecutionReceiptHealthReview =
    reviewConversationProviderExecutionReceiptHealth(store, businessId);

  return {
    businessId: review.businessId,
    reviewRequired: review.reviewRequired,
    reasons: review.disposition.recommendation.healthStatus.health.issues.flatMap(
      (issue) => issue.reasons,
    ),
  };
}
