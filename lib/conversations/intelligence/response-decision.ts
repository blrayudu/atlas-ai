import type { ConversationResponsePlan } from "./response-plan";
import { evaluateConversationResponseEligibility } from "./response-eligibility";

export type ConversationResponseDecision = {
  businessId: string;
  conversationId: string;
  action: ConversationResponsePlan["action"];
  objective: string;
  eligible: boolean;
  requiresHumanReview: boolean;
  reasons: string[];
};

export function analyzeConversationResponseDecision(
  plan: ConversationResponsePlan,
): ConversationResponseDecision {
  const eligibility = evaluateConversationResponseEligibility(plan);

  return {
    businessId: plan.businessId,
    conversationId: plan.conversationId,
    action: plan.action,
    objective: plan.objective,
    eligible: eligibility.eligible,
    requiresHumanReview: plan.requiresHumanReview,
    reasons: [...plan.reasons, eligibility.reason],
  };
}
