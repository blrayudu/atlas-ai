import type { ConversationProviderExecutionAnalysis } from "./provider-execution-analysis";
import type { ConversationProviderExecutionReceipt } from "./provider-execution-receipt";
import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";

export type ConversationProviderExecutionReceiptPersistence = {
  receipt: ConversationProviderExecutionReceipt;
  persisted: boolean;
  reasons: string[];
};

export function persistConversationProviderExecutionReceipt(
  store: ConversationProviderExecutionReceiptStore,
  analysis: ConversationProviderExecutionAnalysis,
): ConversationProviderExecutionReceiptPersistence {
  const receipt = analysis.receipt;
  const existing = store.get(receipt.executionKey);
  const reasons: string[] = [];

  if (existing) {
    reasons.push(
      "A provider execution receipt already exists for this execution identity; the existing receipt is preserved.",
    );

    return {
      receipt: existing,
      persisted: false,
      reasons,
    };
  }

  store.save(receipt);
  reasons.push(
    "Provider execution receipt was persisted for the tenant-scoped execution identity.",
  );

  return {
    receipt,
    persisted: true,
    reasons,
  };
}
