import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
} from "./provider-execution-receipt-health-review-record-integrity";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatus =
  "HEALTHY"
  | "INVALID";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatusResult = {
  businessId: string;
  status: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatus;
  integrity: ConversationProviderExecutionReceiptHealthReviewRecordIntegrity;
};

export function analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatus(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatusResult {
  const integrity =
    analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrity(
      store,
      businessId,
    );

  return {
    businessId,
    status: integrity.valid ? "HEALTHY" : "INVALID",
    integrity,
  };
}
