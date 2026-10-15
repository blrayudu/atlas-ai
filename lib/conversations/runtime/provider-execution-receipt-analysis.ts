import type { ConversationProviderExecutionReceipt } from "./provider-execution-receipt";
import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";

export type ConversationProviderExecutionReceiptAnalysis = {
  executionKey: string;
  found: boolean;
  receipt: ConversationProviderExecutionReceipt | null;
  executed: boolean;
  status: ConversationProviderExecutionReceipt["status"] | null;
  reasons: string[];
};

export function analyzeConversationProviderExecutionReceipt(
  store: ConversationProviderExecutionReceiptStore,
  executionKey: string,
): ConversationProviderExecutionReceiptAnalysis {
  const receipt = store.get(executionKey);

  if (!receipt) {
    return {
      executionKey,
      found: false,
      receipt: null,
      executed: false,
      status: null,
      reasons: [
        "No persisted provider execution receipt exists for the requested execution identity.",
      ],
    };
  }

  return {
    executionKey,
    found: true,
    receipt,
    executed: receipt.executed,
    status: receipt.status,
    reasons: [...receipt.reasons],
  };
}
