import type { ConversationOutboundExecutionCandidate } from "./outbound-execution";

export type ConversationOutboundExecutionApproval = {
  businessId: string;
  conversationId: string;
  approved: boolean;
  outcome: ConversationOutboundExecutionCandidate["outcome"];
  content: string | null;
  reasons: string[];
};

export function approveConversationOutboundExecution(
  candidate: ConversationOutboundExecutionCandidate,
): ConversationOutboundExecutionApproval {
  const reasons = [...candidate.reasons];

  if (candidate.outcome !== "READY") {
    reasons.push("Outbound execution can only be approved for a READY candidate.");

    return {
      businessId: candidate.businessId,
      conversationId: candidate.conversationId,
      approved: false,
      outcome: candidate.outcome,
      content: null,
      reasons,
    };
  }

  if (!candidate.content?.trim()) {
    reasons.push("Outbound execution cannot be approved without response content.");

    return {
      businessId: candidate.businessId,
      conversationId: candidate.conversationId,
      approved: false,
      outcome: "REVIEW",
      content: null,
      reasons,
    };
  }

  reasons.push("Outbound execution was explicitly approved for the prepared response.");

  return {
    businessId: candidate.businessId,
    conversationId: candidate.conversationId,
    approved: true,
    outcome: candidate.outcome,
    content: candidate.content,
    reasons,
  };
}
