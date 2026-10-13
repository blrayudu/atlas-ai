import type { ConversationProviderExecutionResult } from "./provider-execution";
import type { ConversationProviderExecutionIdentity } from "./provider-execution-identity";

export type ConversationProviderExecutionAudit = {
  businessId: string;
  conversationId: string;
  executionKey: string;
  executed: boolean;
  outcome: ConversationProviderExecutionResult["outcome"];
  providerId: string | null;
  providerMessageId: string | null;
  acceptedAt: string | null;
  reasons: string[];
};

export function buildConversationProviderExecutionAudit(
  execution: ConversationProviderExecutionResult,
  identity: ConversationProviderExecutionIdentity,
): ConversationProviderExecutionAudit {
  return {
    businessId: execution.businessId,
    conversationId: execution.conversationId,
    executionKey: identity.key,
    executed: execution.executed,
    outcome: execution.outcome,
    providerId: execution.result?.providerId ?? null,
    providerMessageId: execution.result?.providerMessageId ?? null,
    acceptedAt: execution.result?.acceptedAt ?? null,
    reasons: [...execution.reasons],
  };
}
