import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDispositionResult,
} from "./provider-execution-receipt-health-review-record-integrity-disposition";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction =
  | "NO_ACTION"
  | "REVIEW";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult = {
  businessId: string;
  action: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction;
  disposition: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDispositionResult;
};

export function determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult {
  const disposition =
    determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition(
      store,
      businessId,
    );

  return {
    businessId,
    action: disposition.disposition === "CLEAR" ? "NO_ACTION" : "REVIEW",
    disposition,
  };
}
