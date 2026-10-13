import type { ConversationAction, ConversationMessage } from "./types";
import { analyzeConversationNextAction } from "./next-action";

export type ConversationResponsePlan = {
  businessId: string;
  conversationId: string;
  action: ConversationAction;
  objective: string;
  requiresHumanReview: boolean;
  reasons: string[];
};

const OBJECTIVES: Record<ConversationAction, string> = {
  CONTINUE_CONVERSATION: "Continue the conversation and move the prospect toward qualification.",
  ANSWER_QUESTION: "Answer the prospect's latest question using approved business context.",
  HANDLE_OBJECTION: "Address the prospect's objection before asking for another commitment.",
  FOLLOW_UP_LATER: "Schedule or prepare a policy-controlled follow-up for a later time.",
  BOOK_APPOINTMENT: "Guide the prospect toward the requested appointment or booking step.",
  STOP_CONTACT: "Do not initiate further contact with this prospect.",
  REVIEW: "Route the conversation to a human for review before taking action.",
  WAIT_FOR_RESPONSE: "Wait for the prospect to respond before taking another conversational action.",
};

export function analyzeConversationResponsePlan(
  messages: ConversationMessage[],
): ConversationResponsePlan | null {
  const nextAction = analyzeConversationNextAction(messages);

  if (!nextAction) return null;

  const requiresHumanReview = nextAction.nextAction === "REVIEW";

  return {
    businessId: nextAction.businessId,
    conversationId: nextAction.conversationId,
    action: nextAction.nextAction,
    objective: OBJECTIVES[nextAction.nextAction],
    requiresHumanReview,
    reasons: nextAction.reasons,
  };
}
