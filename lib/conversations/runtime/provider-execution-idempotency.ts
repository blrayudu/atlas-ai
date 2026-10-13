import type { ConversationProviderExecutionIdentity } from "./provider-execution-identity";

export type ConversationProviderExecutionIdempotency = {
  duplicate: boolean;
  reason: string;
};

export function evaluateConversationProviderExecutionIdempotency(
  identity: ConversationProviderExecutionIdentity,
  executedKeys: readonly string[] = [],
): ConversationProviderExecutionIdempotency {
  if (executedKeys.includes(identity.key)) {
    return {
      duplicate: true,
      reason: "Outbound provider execution was already completed for this execution identity.",
    };
  }

  return {
    duplicate: false,
    reason: "Outbound provider execution identity has not been executed yet.",
  };
}
