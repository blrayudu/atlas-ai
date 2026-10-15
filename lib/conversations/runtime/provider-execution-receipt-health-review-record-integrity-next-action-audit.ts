import type { ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult } from "./provider-execution-receipt-health-review-record-integrity-next-action";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionAudit = {
  businessId: string;
  action: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult["action"];
  integrityAction: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult["integrity"]["action"];
  disposition: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult["integrity"]["disposition"]["disposition"];
  reasons: string[];
};

export function buildConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionAudit(
  nextAction: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionAudit {
  return {
    businessId: nextAction.businessId,
    action: nextAction.action,
    integrityAction: nextAction.integrity.action,
    disposition: nextAction.integrity.disposition.disposition,
    reasons: [...nextAction.integrity.disposition.summary.reasons],
  };
}
