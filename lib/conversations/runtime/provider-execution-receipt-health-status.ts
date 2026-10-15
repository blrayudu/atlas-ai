import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  analyzeConversationProviderExecutionReceiptHealth,
  type ConversationProviderExecutionReceiptHealth,
} from "./provider-execution-receipt-health";

export type ConversationProviderExecutionReceiptHealthStatus =
  | "HEALTHY"
  | "INVALID";

export type ConversationProviderExecutionReceiptHealthStatusResult = {
  businessId: string;
  status: ConversationProviderExecutionReceiptHealthStatus;
  health: ConversationProviderExecutionReceiptHealth;
};

export function analyzeConversationProviderExecutionReceiptHealthStatus(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthStatusResult {
  const health = analyzeConversationProviderExecutionReceiptHealth(store, businessId);

  return {
    businessId,
    status: health.healthy ? "HEALTHY" : "INVALID",
    health,
  };
}
