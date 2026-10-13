import type { ConversationAction, ConversationMessage } from "./types";
import { analyzeConversationState, type ConversationStateAnalysis } from "./state";
import { analyzeConversationTimeline } from "./timeline";

export type ConversationNextActionAnalysis = {
  businessId: string;
  conversationId: string;
  nextAction: ConversationAction;
  state: ConversationStateAnalysis["state"];
  awaitingResponse: boolean;
  reasons: string[];
};

export function analyzeConversationNextAction(
  messages: ConversationMessage[],
): ConversationNextActionAnalysis | null {
  const state = analyzeConversationState(messages);
  const timeline = analyzeConversationTimeline(messages);

  if (!state || !timeline) return null;

  if (state.state === "STOPPED" || state.state === "NOT_INTERESTED") {
    return {
      businessId: state.businessId,
      conversationId: state.conversationId,
      nextAction: "STOP_CONTACT",
      state: state.state,
      awaitingResponse: timeline.awaitingResponse,
      reasons: [...state.reasons, "No further automated contact should be initiated."],
    };
  }

  if (state.needsHumanReview || state.state === "REVIEW") {
    return {
      businessId: state.businessId,
      conversationId: state.conversationId,
      nextAction: "REVIEW",
      state: state.state,
      awaitingResponse: timeline.awaitingResponse,
      reasons: [...state.reasons, "Human review takes priority over automated follow-up."],
    };
  }

  if (timeline.awaitingResponse) {
    return {
      businessId: state.businessId,
      conversationId: state.conversationId,
      nextAction: "WAIT_FOR_RESPONSE",
      state: state.state,
      awaitingResponse: true,
      reasons: ["The latest message was sent by Atlas; wait for the prospect's response."],
    };
  }

  const recommendedAction = state.latest?.result.recommendedAction ?? "REVIEW";

  return {
    businessId: state.businessId,
    conversationId: state.conversationId,
    nextAction: recommendedAction,
    state: state.state,
    awaitingResponse: timeline.awaitingResponse,
    reasons: state.reasons,
  };
}
