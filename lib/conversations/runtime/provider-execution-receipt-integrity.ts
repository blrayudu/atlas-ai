import type { ConversationProviderExecutionReceipt } from "./provider-execution-receipt";
import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";

export type ConversationProviderExecutionReceiptIntegrity = {
  businessId: string;
  total: number;
  valid: number;
  invalid: number;
  executionKeys: string[];
  issues: Array<{
    executionKey: string;
    reasons: string[];
  }>;
};

export function analyzeConversationProviderExecutionReceiptIntegrity(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptIntegrity {
  const receipts = store.list(businessId);
  const result: ConversationProviderExecutionReceiptIntegrity = {
    businessId,
    total: receipts.length,
    valid: 0,
    invalid: 0,
    executionKeys: [],
    issues: [],
  };

  for (const receipt of receipts) {
    result.executionKeys.push(receipt.executionKey);
    const reasons = getReceiptIntegrityIssues(receipt);

    if (reasons.length === 0) {
      result.valid += 1;
    } else {
      result.invalid += 1;
      result.issues.push({
        executionKey: receipt.executionKey,
        reasons,
      });
    }
  }

  return result;
}

function getReceiptIntegrityIssues(
  receipt: ConversationProviderExecutionReceipt,
): string[] {
  const reasons: string[] = [];

  if (receipt.executed && receipt.status !== "SENT") {
    reasons.push("An executed receipt must have SENT status.");
  }

  if (receipt.executed && !receipt.providerId?.trim()) {
    reasons.push("An executed receipt is missing a provider identifier.");
  }

  if (receipt.executed && !receipt.providerMessageId?.trim()) {
    reasons.push("An executed receipt is missing a provider message identifier.");
  }

  if (receipt.executed && !receipt.acceptedAt?.trim()) {
    reasons.push("An executed receipt is missing its accepted timestamp.");
  }

  if (!receipt.executed && receipt.status === "SENT") {
    reasons.push("A non-executed receipt cannot have SENT status.");
  }

  return reasons;
}
