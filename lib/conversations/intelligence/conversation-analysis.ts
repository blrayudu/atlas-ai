import type { ConversationMessage } from "./types";
import type { ConversationAnalysis } from "./types";
import { analyzeConversationTimeline } from "./timeline";
import { analyzeConversationState } from "./state";
import { analyzeConversationResponseDecisionAnalysis } from "./response-decision-analysis";

export type ConversationIntelligenceAnalysis = {
  timeline: ReturnType<typeof analyzeConversationTimeline>;
  state: ReturnType<typeof analyzeConversationState>;
  responseDecision: ReturnType<typeof analyzeConversationResponseDecisionAnalysis>;
};

export function analyzeConversationIntelligence(
  messages: ConversationMessage[],
): ConversationIntelligenceAnalysis | null {
  if (messages.length === 0) {
    return null;
  }

  return {
    timeline: analyzeConversationTimeline(messages),
    state: analyzeConversationState(messages),
    responseDecision: analyzeConversationResponseDecisionAnalysis(messages),
  };
}
