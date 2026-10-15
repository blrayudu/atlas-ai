import {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit,
  type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditAnalysis,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-analysis";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus =
  | "VALID"
  | "INVALID";

export type ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusResult = {
  businessId: string | null;
  status: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus;
  analysis: ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditAnalysis;
};

export function analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus(
  value: unknown,
): ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusResult {
  const analysis =
    analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit(value);

  return {
    businessId: analysis.businessId,
    status: analysis.valid ? "VALID" : "INVALID",
    analysis,
  };
}
