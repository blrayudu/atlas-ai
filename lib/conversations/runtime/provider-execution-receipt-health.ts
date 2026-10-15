import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  summarizeConversationProviderExecutionReceipts,
} from "./provider-execution-receipt-summary";
import {
  analyzeConversationProviderExecutionReceiptIntegrity,
} from "./provider-execution-receipt-integrity";

export type ConversationProviderExecutionReceiptHealth = {
  businessId: string;
  total: number;
  executed: number;
  valid: number;
  invalid: number;
  healthy: boolean;
  issues: Array<{
    executionKey: string;
    reasons: string[];
  }>;
};

export function analyzeConversationProviderExecutionReceiptHealth(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealth {
  const summary = summarizeConversationProviderExecutionReceipts(store, businessId);
  const integrity = analyzeConversationProviderExecutionReceiptIntegrity(
    store,
    businessId,
  );

  return {
    businessId,
    total: summary.total,
    executed: summary.executed,
    valid: integrity.valid,
    invalid: integrity.invalid,
    healthy: integrity.invalid === 0,
    issues: integrity.issues.map((issue) => ({
      executionKey: issue.executionKey,
      reasons: [...issue.reasons],
    })),
  };
}
