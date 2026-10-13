import type { ConversationResponsePlan } from "./response-plan";

export type ConversationResponseEligibility = {
  eligible: boolean;
  reason: string;
};

export function evaluateConversationResponseEligibility(
  plan: ConversationResponsePlan,
): ConversationResponseEligibility {
  if (plan.requiresHumanReview || plan.action === "REVIEW") {
    return {
      eligible: false,
      reason: "Human review is required before taking a conversational action.",
    };
  }

  if (plan.action === "STOP_CONTACT") {
    return {
      eligible: false,
      reason: "Contact must remain stopped; no conversational action is eligible.",
    };
  }

  if (plan.action === "WAIT_FOR_RESPONSE") {
    return {
      eligible: false,
      reason: "The conversation is awaiting a prospect response.",
    };
  }

  return {
    eligible: true,
    reason: "The response plan is eligible for the next policy-controlled step.",
  };
}
