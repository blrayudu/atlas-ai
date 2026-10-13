import type { ConversationMessage } from "./types";

export type ConversationTimelineAnalysis = {
  businessId: string;
  conversationId: string;
  messageCount: number;
  inboundMessageCount: number;
  outboundMessageCount: number;
  latestMessage: ConversationMessage | null;
  latestInboundMessage: ConversationMessage | null;
  latestOutboundMessage: ConversationMessage | null;
  awaitingResponse: boolean;
};

function latestByCreatedAt(messages: ConversationMessage[]): ConversationMessage | null {
  return [...messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1) ?? null;
}

export function analyzeConversationTimeline(
  messages: ConversationMessage[],
): ConversationTimelineAnalysis | null {
  const firstMessage = messages[0];
  if (!firstMessage) return null;

  const inbound = messages.filter((message) => message.role === "USER");
  const outbound = messages.filter((message) => message.role === "ASSISTANT");
  const latestMessage = latestByCreatedAt(messages);
  const latestInboundMessage = latestByCreatedAt(inbound);
  const latestOutboundMessage = latestByCreatedAt(outbound);

  return {
    businessId: firstMessage.businessId,
    conversationId: firstMessage.conversationId,
    messageCount: messages.length,
    inboundMessageCount: inbound.length,
    outboundMessageCount: outbound.length,
    latestMessage,
    latestInboundMessage,
    latestOutboundMessage,
    awaitingResponse: latestMessage?.role === "ASSISTANT",
  };
}
