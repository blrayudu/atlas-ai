import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  summarizeConversationProviderExecutionReceiptHealthReview,
  type ConversationProviderExecutionReceiptHealthReviewSummary,
} from "./provider-execution-receipt-health-review-summary";

export type ConversationProviderExecutionReceiptHealthReviewAction =
  | "NO_ACTION"
  | "REVIEW";

export type ConversationProviderExecutionReceiptHealthReviewActionResult = {
  businessId: string;
  action: ConversationProviderExecutionReceiptHealthReviewAction;
  review: ConversationProviderExecutionReceiptHealthReviewSummary;
  reasons: string[];
};

export function determineConversationProviderExecutionReceiptHealthReviewAction(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewActionResult {
  const review = summarizeConversationProviderExecutionReceiptHealthReview(
    store,
    businessId,
  );

  return {
    businessId: review.businessId,
    action: review.reviewRequired ? "REVIEW" : "NO_ACTION",
    review,
    reasons: [...review.reasons],
  };
}
