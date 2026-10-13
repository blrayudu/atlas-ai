import type { CommunicationMessage } from "@/lib/communication/types";

export type ConversationProviderExecutionIdentity = {
  businessId: string;
  conversationId: string;
  actionId: string;
  key: string;
};

export function buildConversationProviderExecutionIdentity(
  message: CommunicationMessage,
  conversationId: string,
): ConversationProviderExecutionIdentity {
  return {
    businessId: message.businessId,
    conversationId,
    actionId: message.actionId,
    key: `${message.businessId}:${conversationId}:${message.actionId}`,
  };
}
