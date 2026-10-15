import type { ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult } from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit = {
  businessId: string;
  outcome: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult["outcome"];
  nextAction: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult["nextAction"]["action"];
  disposition: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult["nextAction"]["integrity"]["disposition"]["disposition"];
  reasons: string[];
};

export function buildConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit(
  outcome: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit {
  return {
    businessId: outcome.businessId,
    outcome: outcome.outcome,
    nextAction: outcome.nextAction.action,
    disposition: outcome.nextAction.integrity.disposition.disposition,
    reasons: [...outcome.nextAction.integrity.disposition.summary.reasons],
  };
}
