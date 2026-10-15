import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult,
} from "./provider-execution-receipt-health-review-record-integrity-next-action";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcome =
  | "CLEAR"
  | "REVIEW_REQUIRED";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult = {
  businessId: string;
  outcome: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcome;
  nextAction: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult;
};

export function determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcome(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult {
  const nextAction =
    determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction(
      store,
      businessId,
    );

  return {
    businessId,
    outcome: nextAction.action === "NO_ACTION" ? "CLEAR" : "REVIEW_REQUIRED",
    nextAction,
  };
}
