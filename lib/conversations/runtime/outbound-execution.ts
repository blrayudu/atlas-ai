import type { ConversationResponseCandidate } from "./types";

export const CONVERSATION_OUTBOUND_EXECUTION_OUTCOMES = [
  "READY",
  "BLOCKED",
  "REVIEW",
  "WAIT_FOR_RESPONSE",
] as const;

export type ConversationOutboundExecutionOutcome =
  (typeof CONVERSATION_OUTBOUND_EXECUTION_OUTCOMES)[number];

export type ConversationOutboundExecutionCandidate = {
  businessId: string;
  conversationId: string;
  action: ConversationResponseCandidate["action"];
  content: string | null;
  outcome: ConversationOutboundExecutionOutcome;
  executionApproved: false;
  reasons: string[];
};

export function buildConversationOutboundExecutionCandidate(
  candidate: ConversationResponseCandidate,
): ConversationOutboundExecutionCandidate {
  let outcome: ConversationOutboundExecutionOutcome = "READY";
  const reasons = [...candidate.reasons];

  if (candidate.outcome === "REVIEW") {
    outcome = "REVIEW";
    reasons.push("Human review is required before outbound execution.");
  } else if (candidate.outcome === "BLOCKED") {
    outcome = "BLOCKED";
    reasons.push("Outbound execution is blocked by the conversation decision.");
  } else if (candidate.outcome === "WAIT_FOR_RESPONSE") {
    outcome = "WAIT_FOR_RESPONSE";
    reasons.push("Outbound execution is deferred until the prospect responds.");
  } else if (!candidate.content?.trim()) {
    outcome = "REVIEW";
    reasons.push("Outbound execution requires non-empty generated response content.");
  }

  return {
    businessId: candidate.businessId,
    conversationId: candidate.conversationId,
    action: candidate.action,
    content: outcome === "READY" ? candidate.content : null,
    outcome,
    executionApproved: false,
    reasons,
  };
}
