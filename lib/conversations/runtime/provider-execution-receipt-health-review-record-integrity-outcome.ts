import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult,
} from "./provider-execution-receipt-health-review-record-integrity-action";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcome =
  | "CLEAR"
  | "REVIEW_REQUIRED";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult = {
  businessId: string;
  outcome: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcome;
  action: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult;
};

export function determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcome(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult {
  const action =
    determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction(
      store,
      businessId,
    );

  return {
    businessId,
    outcome: action.action === "NO_ACTION" ? "CLEAR" : "REVIEW_REQUIRED",
    action,
  };
}
