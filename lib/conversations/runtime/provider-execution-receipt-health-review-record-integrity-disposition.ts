import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  summarizeConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegritySummary,
} from "./provider-execution-receipt-health-review-record-integrity-summary";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition =
  | "CLEAR"
  | "REVIEW_REQUIRED";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDispositionResult = {
  businessId: string;
  disposition: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition;
  summary: ConversationProviderExecutionReceiptHealthReviewRecordIntegritySummary;
};

export function determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDispositionResult {
  const summary = summarizeConversationProviderExecutionReceiptHealthReviewRecordIntegrity(
    store,
    businessId,
  );

  return {
    businessId,
    disposition: summary.found && summary.valid ? "CLEAR" : "REVIEW_REQUIRED",
    summary,
  };
}
