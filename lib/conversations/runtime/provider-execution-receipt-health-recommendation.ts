import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  analyzeConversationProviderExecutionReceiptHealthStatus,
  type ConversationProviderExecutionReceiptHealthStatusResult,
} from "./provider-execution-receipt-health-status";

export type ConversationProviderExecutionReceiptHealthRecommendation =
  | "NO_ACTION"
  | "REVIEW_INVALID_RECEIPTS";

export type ConversationProviderExecutionReceiptHealthRecommendationResult = {
  businessId: string;
  recommendation: ConversationProviderExecutionReceiptHealthRecommendation;
  healthStatus: ConversationProviderExecutionReceiptHealthStatusResult;
};

export function recommendConversationProviderExecutionReceiptHealthAction(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthRecommendationResult {
  const healthStatus = analyzeConversationProviderExecutionReceiptHealthStatus(
    store,
    businessId,
  );

  return {
    businessId,
    recommendation:
      healthStatus.status === "HEALTHY"
        ? "NO_ACTION"
        : "REVIEW_INVALID_RECEIPTS",
    healthStatus,
  };
}
