import type { ConversationProviderExecutionReceipt } from "./provider-execution-receipt";
import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";

export type ConversationProviderExecutionReceiptSummary = {
  businessId: string;
  total: number;
  executed: number;
  blocked: number;
  review: number;
  waitForResponse: number;
  sent: number;
  executionKeys: string[];
};

export function summarizeConversationProviderExecutionReceipts(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptSummary {
  const receipts = store.list(businessId);

  return receipts.reduce<ConversationProviderExecutionReceiptSummary>(
    (summary, receipt: ConversationProviderExecutionReceipt) => {
      summary.total += 1;
      summary.executed += receipt.executed ? 1 : 0;
      summary.executionKeys.push(receipt.executionKey);

      if (receipt.status === "SENT") {
        summary.sent += 1;
      } else if (receipt.status === "BLOCKED") {
        summary.blocked += 1;
      } else if (receipt.status === "REVIEW") {
        summary.review += 1;
      } else if (receipt.status === "WAIT_FOR_RESPONSE") {
        summary.waitForResponse += 1;
      }

      return summary;
    },
    {
      businessId,
      total: 0,
      executed: 0,
      blocked: 0,
      review: 0,
      waitForResponse: 0,
      sent: 0,
      executionKeys: [],
    },
  );
}
