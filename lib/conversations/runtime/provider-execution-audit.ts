import type { ConversationProviderExecutionResult } from "./provider-execution";

export type ConversationProviderExecutionAudit = {
  businessId: string;
  conversationId: string;
  executed: boolean;
  outcome: ConversationProviderExecutionResult["outcome"];
  providerId: string | null;
  providerMessageId: string | null;
  acceptedAt: string | null;
  reasons: string[];
};

export function buildConversationProviderExecutionAudit(
  execution: ConversationProviderExecutionResult,
): ConversationProviderExecutionAudit {
  return {
    businessId: execution.businessId,
    conversationId: execution.conversationId,
    executed: execution.executed,
    outcome: execution.outcome,
    providerId: execution.result?.providerId ?? null,
    providerMessageId: execution.result?.providerMessageId ?? null,
    acceptedAt: execution.result?.acceptedAt ?? null,
    reasons: [...execution.reasons],
  };
}
