import type { ConversationProviderExecutionReceiptHealthReviewRecord } from "./provider-execution-receipt-health-review-record";

export type ConversationProviderExecutionReceiptHealthReviewRecordStore = {
  get(businessId: string):
    | ConversationProviderExecutionReceiptHealthReviewRecord
    | undefined;
  list(businessId: string): ConversationProviderExecutionReceiptHealthReviewRecord[];
  save(
    record: ConversationProviderExecutionReceiptHealthReviewRecord,
  ): ConversationProviderExecutionReceiptHealthReviewRecord;
};

const STORAGE_KEY = "atlas-conversation-provider-execution-receipt-health-review-records";

function readRecords(): ConversationProviderExecutionReceiptHealthReviewRecord[] {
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

function writeRecords(
  records: ConversationProviderExecutionReceiptHealthReviewRecord[],
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function createLocalStorageConversationProviderExecutionReceiptHealthReviewRecordStore(): ConversationProviderExecutionReceiptHealthReviewRecordStore {
  return {
    get(businessId) {
      return readRecords().find((record) => record.businessId === businessId);
    },
    list(businessId) {
      return readRecords().filter((record) => record.businessId === businessId);
    },
    save(record) {
      const records = readRecords();
      const index = records.findIndex(
        (candidate) => candidate.businessId === record.businessId,
      );

      const storedRecord = {
        ...record,
        reasons: [...record.reasons],
      };

      if (index === -1) {
        records.push(storedRecord);
      } else {
        records[index] = storedRecord;
      }

      writeRecords(records);
      return storedRecord;
    },
  };
}
