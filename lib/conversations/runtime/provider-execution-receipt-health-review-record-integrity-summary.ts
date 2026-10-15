import type { ConversationProviderExecutionReceiptHealthReviewRecordStore } from "./provider-execution-receipt-health-review-record-store";
import {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
} from "./provider-execution-receipt-health-review-record-integrity";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegritySummary = {
  businessId: string;
  found: boolean;
  valid: boolean;
  reasons: string[];
};

export function summarizeConversationProviderExecutionReceiptHealthReviewRecordIntegrity(
  store: ConversationProviderExecutionReceiptHealthReviewRecordStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegritySummary {
  const integrity: ConversationProviderExecutionReceiptHealthReviewRecordIntegrity =
    analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrity(
      store,
      businessId,
    );

  return {
    businessId: integrity.businessId,
    found: integrity.found,
    valid: integrity.valid,
    reasons: [...integrity.reasons],
  };
}
