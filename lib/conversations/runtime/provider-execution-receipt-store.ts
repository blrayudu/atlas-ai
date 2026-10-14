import type { ConversationProviderExecutionReceipt } from "./provider-execution-receipt";

export type ConversationProviderExecutionReceiptStore = {
  get(executionKey: string): ConversationProviderExecutionReceipt | undefined;
  list(businessId: string): ConversationProviderExecutionReceipt[];
  save(receipt: ConversationProviderExecutionReceipt): ConversationProviderExecutionReceipt;
};

const STORAGE_KEY = "atlas-conversation-provider-execution-receipts";

function readReceipts(): ConversationProviderExecutionReceipt[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeReceipts(receipts: ConversationProviderExecutionReceipt[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
}

export function createLocalStorageConversationProviderExecutionReceiptStore(): ConversationProviderExecutionReceiptStore {
  return {
    get(executionKey) {
      return readReceipts().find(
        (receipt) => receipt.executionKey === executionKey,
      );
    },
    list(businessId) {
      return readReceipts().filter((receipt) => receipt.businessId === businessId);
    },
    save(receipt) {
      const receipts = readReceipts();
      const index = receipts.findIndex(
        (candidate) => candidate.executionKey === receipt.executionKey,
      );

      if (index === -1) {
        receipts.push(receipt);
      } else {
        receipts[index] = receipt;
      }

      writeReceipts(receipts);
      return receipt;
    },
  };
}
