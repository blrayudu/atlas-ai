import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";
import {
  recommendConversationProviderExecutionReceiptHealthAction,
  type ConversationProviderExecutionReceiptHealthRecommendationResult,
} from "./provider-execution-receipt-health-recommendation";

export type ConversationProviderExecutionReceiptHealthDisposition =
  | "CLEAR"
  | "REVIEW_REQUIRED";

export type ConversationProviderExecutionReceiptHealthDispositionResult = {
  businessId: string;
  disposition: ConversationProviderExecutionReceiptHealthDisposition;
  recommendation: ConversationProviderExecutionReceiptHealthRecommendationResult;
};

export function determineConversationProviderExecutionReceiptHealthDisposition(
  store: ConversationProviderExecutionReceiptStore,
  businessId: string,
): ConversationProviderExecutionReceiptHealthDispositionResult {
  const recommendation = recommendConversationProviderExecutionReceiptHealthAction(
    store,
    businessId,
  );

  return {
    businessId,
    disposition:
      recommendation.recommendation === "NO_ACTION"
        ? "CLEAR"
        : "REVIEW_REQUIRED",
    recommendation,
  };
}
