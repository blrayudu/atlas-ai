import type { ConversationOutboundExecutionApproval } from "./outbound-approval";

export const CONVERSATION_OUTBOUND_RUNTIME_OUTCOMES = [
  "EXECUTABLE",
  "BLOCKED",
  "REVIEW",
  "WAIT_FOR_RESPONSE",
] as const;

export type ConversationOutboundRuntimeOutcome =
  (typeof CONVERSATION_OUTBOUND_RUNTIME_OUTCOMES)[number];

export type ConversationOutboundRuntimeRequest = {
  businessId: string;
  conversationId: string;
  outcome: ConversationOutboundRuntimeOutcome;
  content: string | null;
  executionApproved: boolean;
  reasons: string[];
};

export function buildConversationOutboundRuntimeRequest(
  approval: ConversationOutboundExecutionApproval,
): ConversationOutboundRuntimeRequest {
  const reasons = [...approval.reasons];

  if (!approval.approved) {
    const outcome: ConversationOutboundRuntimeOutcome =
      approval.outcome === "WAIT_FOR_RESPONSE"
        ? "WAIT_FOR_RESPONSE"
        : approval.outcome === "REVIEW"
          ? "REVIEW"
          : "BLOCKED";

    reasons.push("Outbound runtime execution requires explicit approval.");

    return {
      businessId: approval.businessId,
      conversationId: approval.conversationId,
      outcome,
      content: null,
      executionApproved: false,
      reasons,
    };
  }

  if (!approval.content?.trim()) {
    reasons.push("Approved outbound execution requires non-empty response content.");

    return {
      businessId: approval.businessId,
      conversationId: approval.conversationId,
      outcome: "REVIEW",
      content: null,
      executionApproved: false,
      reasons,
    };
  }

  reasons.push(
    "Outbound runtime execution is prepared from the explicitly approved response.",
  );

  return {
    businessId: approval.businessId,
    conversationId: approval.conversationId,
    outcome: "EXECUTABLE",
    content: approval.content,
    executionApproved: true,
    reasons,
  };
}
