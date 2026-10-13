import type { ConversationResponseDecision } from "./response-decision";

export type ConversationResponseDecisionAudit = {
  businessId: string;
  conversationId: string;
  action: ConversationResponseDecision["action"];
  outcome: "ELIGIBLE" | "BLOCKED";
  requiresHumanReview: boolean;
  reasons: string[];
};

export function buildConversationResponseDecisionAudit(
  decision: ConversationResponseDecision,
): ConversationResponseDecisionAudit {
  return {
    businessId: decision.businessId,
    conversationId: decision.conversationId,
    action: decision.action,
    outcome: decision.eligible ? "ELIGIBLE" : "BLOCKED",
    requiresHumanReview: decision.requiresHumanReview,
    reasons: decision.reasons,
  };
}
