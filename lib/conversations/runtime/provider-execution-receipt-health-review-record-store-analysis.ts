import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  analyzeConversationProviderExecutionReceiptHealthReviewRecord,
  type ConversationProviderExecutionReceiptHealthReviewRecordAnalysis,
} from "./provider-execution-receipt-health-review-record-analysis";

export type ConversationProviderExecutionReceiptHealthReviewRecordStoreAnalysis = {
  businessId: string;
  found: boolean;
  record: ConversationProviderExecutionReceiptHealthReviewRecordAnalysis | null;
};

export function analyzeConversationProviderExecutionReceiptHealthReviewRecordStore(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordStoreAnalysis {
  const record = store.get(businessId);

  return {
    businessId,
    found: Boolean(record),
    record: record
      ? analyzeConversationProviderExecutionReceiptHealthReviewRecord(record)
      : null,
  };
}
