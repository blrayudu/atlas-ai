import type { ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult } from "./provider-execution-receipt-health-review-record-integrity-outcome";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeAudit = {
  businessId: string;
  outcome: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult["outcome"];
  action: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult["action"]["action"];
  disposition: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult["action"]["disposition"]["disposition"];
  reasons: string[];
};

export function buildConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeAudit(
  outcome: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeResult,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeAudit {
  return {
    businessId: outcome.businessId,
    outcome: outcome.outcome,
    action: outcome.action.action,
    disposition: outcome.action.disposition.disposition,
    reasons: [...outcome.action.disposition.summary.reasons],
  };
}
