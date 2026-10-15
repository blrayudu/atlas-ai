import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  determineConversationProviderExecutionReceiptHealthDisposition,
  type ConversationProviderExecutionReceiptHealthDispositionResult,
} from "./provider-execution-receipt-health-disposition";

export type ConversationProviderExecutionReceiptHealthReview = {
  businessId: string;
  reviewRequired: boolean;
  disposition: ConversationProviderExecutionReceiptHealthDispositionResult;
};

export function reviewConversationProviderExecutionReceiptHealth(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthReview {
  const disposition = determineConversationProviderExecutionReceiptHealthDisposition(
    store,
    businessId,
  );

  return {
    businessId,
    reviewRequired: disposition.disposition === "REVIEW_REQUIRED",
    disposition,
  };
}
