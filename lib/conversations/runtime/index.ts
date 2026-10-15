import type { ConversationResponseDecision } from "../intelligence/response-decision";
import type {
  ConversationResponseCandidate,
  ConversationRuntimeOutcome,
} from "./types";

export type { ConversationResponseCandidate, ConversationRuntimeOutcome } from "./types";
export { CONVERSATION_RUNTIME_OUTCOMES } from "./types";
export { generateConversationResponse } from "./response-generation";
export type {
  ConversationResponseGenerationInput,
  ConversationResponseGenerationResult,
} from "./response-generation";
export {
  buildConversationOutboundExecutionCandidate,
  CONVERSATION_OUTBOUND_EXECUTION_OUTCOMES,
} from "./outbound-execution";
export type {
  ConversationOutboundExecutionCandidate,
  ConversationOutboundExecutionOutcome,
} from "./outbound-execution";
export { approveConversationOutboundExecution } from "./outbound-approval";
export type { ConversationOutboundExecutionApproval } from "./outbound-approval";
export {
  buildConversationOutboundRuntimeRequest,
  CONVERSATION_OUTBOUND_RUNTIME_OUTCOMES,
} from "./outbound-runtime";
export type {
  ConversationOutboundRuntimeRequest,
  ConversationOutboundRuntimeOutcome,
} from "./outbound-runtime";
export { executeConversationOutbound } from "./provider-execution";
export type {
  ConversationProviderExecutionInput,
  ConversationProviderExecutionResult,
} from "./provider-execution";
export {
  executeAndPersistConversationProviderExecution,
} from "./provider-execution-receipt-persistence";
export type {
  ConversationProviderExecutionPersistenceInput,
  ConversationProviderExecutionPersistenceResult,
} from "./provider-execution-receipt-persistence";
export { analyzeConversationProviderExecution } from "./provider-execution-analysis";
export type { ConversationProviderExecutionAnalysis } from "./provider-execution-analysis";
export { analyzeConversationProviderExecutionReceipt } from "./provider-execution-receipt-analysis";
export type { ConversationProviderExecutionReceiptAnalysis } from "./provider-execution-receipt-analysis";
export { summarizeConversationProviderExecutionReceipts } from "./provider-execution-receipt-summary";
export type { ConversationProviderExecutionReceiptSummary } from "./provider-execution-receipt-summary";
export { analyzeConversationProviderExecutionReceiptIntegrity } from "./provider-execution-receipt-integrity";
export type { ConversationProviderExecutionReceiptIntegrity } from "./provider-execution-receipt-integrity";
export { analyzeConversationProviderExecutionReceiptHealth } from "./provider-execution-receipt-health";
export type { ConversationProviderExecutionReceiptHealth } from "./provider-execution-receipt-health";
export { analyzeConversationProviderExecutionReceiptHealthStatus } from "./provider-execution-receipt-health-status";
export type {
  ConversationProviderExecutionReceiptHealthStatus,
  ConversationProviderExecutionReceiptHealthStatusResult,
} from "./provider-execution-receipt-health-status";
export {
  recommendConversationProviderExecutionReceiptHealthAction,
} from "./provider-execution-receipt-health-recommendation";
export type {
  ConversationProviderExecutionReceiptHealthRecommendation,
  ConversationProviderExecutionReceiptHealthRecommendationResult,
} from "./provider-execution-receipt-health-recommendation";
export {
  determineConversationProviderExecutionReceiptHealthDisposition,
} from "./provider-execution-receipt-health-disposition";
export type {
  ConversationProviderExecutionReceiptHealthDisposition,
  ConversationProviderExecutionReceiptHealthDispositionResult,
} from "./provider-execution-receipt-health-disposition";
export {
  reviewConversationProviderExecutionReceiptHealth,
} from "./provider-execution-receipt-health-review";
export type {
  ConversationProviderExecutionReceiptHealthReview,
} from "./provider-execution-receipt-health-review";
export {
  summarizeConversationProviderExecutionReceiptHealthReview,
} from "./provider-execution-receipt-health-review-summary";
export type {
  ConversationProviderExecutionReceiptHealthReviewSummary,
} from "./provider-execution-receipt-health-review-summary";
export {
  determineConversationProviderExecutionReceiptHealthReviewAction,
} from "./provider-execution-receipt-health-review-action";
export type {
  ConversationProviderExecutionReceiptHealthReviewAction,
  ConversationProviderExecutionReceiptHealthReviewActionResult,
} from "./provider-execution-receipt-health-review-action";
export {
  buildConversationProviderExecutionReceiptHealthReviewAudit,
} from "./provider-execution-receipt-health-review-audit";
export type {
  ConversationProviderExecutionReceiptHealthReviewAudit,
} from "./provider-execution-receipt-health-review-audit";
export {
  createConversationProviderExecutionReceiptHealthReviewRecord,
} from "./provider-execution-receipt-health-review-record";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecord,
} from "./provider-execution-receipt-health-review-record";
export {
  analyzeConversationProviderExecutionReceiptHealthReviewRecord,
} from "./provider-execution-receipt-health-review-record-analysis";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordAnalysis,
} from "./provider-execution-receipt-health-review-record-analysis";
export {
  createLocalStorageConversationProviderExecutionReceiptHealthReviewRecordStore,
} from "./provider-execution-receipt-health-review-record-store";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordStore,
} from "./provider-execution-receipt-health-review-record-store";
export {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordStore,
} from "./provider-execution-receipt-health-review-record-store-analysis";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordStoreAnalysis,
} from "./provider-execution-receipt-health-review-record-store-analysis";
export {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
} from "./provider-execution-receipt-health-review-record-integrity";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
} from "./provider-execution-receipt-health-review-record-integrity";
export {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatus,
} from "./provider-execution-receipt-health-review-record-integrity-status";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatus,
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityStatusResult,
} from "./provider-execution-receipt-health-review-record-integrity-status";
export {
  summarizeConversationProviderExecutionReceiptHealthReviewRecordIntegrity,
} from "./provider-execution-receipt-health-review-record-integrity-summary";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegritySummary,
} from "./provider-execution-receipt-health-review-record-integrity-summary";
export {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition,
} from "./provider-execution-receipt-health-review-record-integrity-disposition";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDisposition,
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityDispositionResult,
} from "./provider-execution-receipt-health-review-record-integrity-disposition";
export {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction,
} from "./provider-execution-receipt-health-review-record-integrity-action";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityAction,
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityActionResult,
} from "./provider-execution-receipt-health-review-record-integrity-action";
export {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction,
} from "./provider-execution-receipt-health-review-record-integrity-next-action";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextAction,
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionResult,
} from "./provider-execution-receipt-health-review-record-integrity-next-action";
export {
  determineConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcome,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcome,
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeResult,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome";
export {
  buildConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeAudit,
} from "./provider-execution-receipt-health-review-record-integrity-outcome-audit";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityOutcomeAudit,
} from "./provider-execution-receipt-health-review-record-integrity-outcome-audit";
export {
  buildConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionAudit,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-audit";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionAudit,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-audit";
export {
  buildConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit";
export {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAudit,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-analysis";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditAnalysis,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-analysis";
export {
  analyzeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-status";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus,
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusResult,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-status";
export {
  summarizeConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatus,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-status-summary";
export type {
  ConversationProviderExecutionReceiptHealthReviewRecordIntegrityNextActionOutcomeAuditStatusSummary,
} from "./provider-execution-receipt-health-review-record-integrity-next-action-outcome-audit-status-summary";
export { buildConversationProviderExecutionAudit } from "./provider-execution-audit";
export type { ConversationProviderExecutionAudit } from "./provider-execution-audit";
export { buildConversationProviderExecutionIdentity } from "./provider-execution-identity";
export type { ConversationProviderExecutionIdentity } from "./provider-execution-identity";
export { evaluateConversationProviderExecutionIdempotency } from "./provider-execution-idempotency";
export type { ConversationProviderExecutionIdempotency } from "./provider-execution-idempotency";
export { buildConversationProviderExecutionReceipt } from "./provider-execution-receipt";
export type { ConversationProviderExecutionReceipt } from "./provider-execution-receipt";
export { createLocalStorageConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
export type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";

export function buildConversationResponseCandidate(
  decision: ConversationResponseDecision,
  generatedContent: string | null = null,
): ConversationResponseCandidate {
  let outcome: ConversationRuntimeOutcome = "GENERATED";
  let content = generatedContent;
  const reasons = [...decision.reasons];

  if (decision.requiresHumanReview || decision.action === "REVIEW") {
    outcome = "REVIEW";
    content = null;
    reasons.push("Human review is required before generating or sending a response.");
  } else if (decision.action === "STOP_CONTACT") {
    outcome = "BLOCKED";
    content = null;
    reasons.push("Contact is explicitly blocked by the conversation decision.");
  } else if (decision.action === "WAIT_FOR_RESPONSE") {
    outcome = "WAIT_FOR_RESPONSE";
    content = null;
    reasons.push("The latest conversation state requires waiting for the prospect response.");
  } else if (!generatedContent?.trim()) {
    outcome = "REVIEW";
    content = null;
    reasons.push("No generated response content is available for the eligible action.");
  }

  return {
    businessId: decision.businessId,
    conversationId: decision.conversationId,
    action: decision.action,
    objective: decision.objective,
    outcome,
    content,
    reasons,
  };
}
