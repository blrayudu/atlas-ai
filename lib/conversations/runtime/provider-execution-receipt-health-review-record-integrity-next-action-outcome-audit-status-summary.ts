import type { ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusResult } from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-status";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusSummary = {
  businessId: string | null;
  status: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusResult["status"];
  issueCount: number;
  issues: string[];
};

export function summarizeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus(
  result: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusResult,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusSummary {
  return {
    businessId: result.businessId,
    status: result.status,
    issueCount: result.analysis.issues.length,
    issues: [...result.analysis.issues],
  };
}
