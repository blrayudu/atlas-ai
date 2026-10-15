import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult,
} from "./provider-execution-receipt-health-review-record-integrity-action";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction =
  "NO_ACTION"
  | "REVIEW";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult = {
  businessId: string;
  action: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction;
  integrity: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult;
};

export function determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult {
  const integrity = determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction(
    store,
    businessId,
  );

  return {
    businessId,
    action: integrity.action === "NO_ACTION" ? "NO_ACTION" : "REVIEW",
    integrity,
  };
}
