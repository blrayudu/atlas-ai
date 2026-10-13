import type { ConversationProviderExecutionAudit } from "./provider-execution-audit";

export type ConversationProviderExecutionReceipt = {
  businessId: string;
  conversationId: string;
  executionKey: string;
  status: "SENT" | "BLOCKED" | "REVIEW" | "WAIT_FOR_RESPONSE";
  executed: boolean;
  providerId: string | null;
  providerMessageId: string | null;
  acceptedAt: string | null;
  reasons: string[];
};

export function buildConversationProviderExecutionReceipt(
  audit: ConversationProviderExecutionAudit,
): ConversationProviderExecutionReceipt {
  return {
    businessId: audit.businessId,
    conversationId: audit.conversationId,
    executionKey: audit.executionKey,
    status: audit.outcome,
    executed: audit.executed,
    providerId: audit.providerId,
    providerMessageId: audit.providerMessageId,
    acceptedAt: audit.acceptedAt,
    reasons: [...audit.reasons],
  };
}
