import type { ConversationMessage } from "./types";
import type { ConversationResponseDecision } from "./response-decision";
import { analyzeConversationResponsePlan } from "./response-plan";
import { analyzeConversationResponseDecision } from "./response-decision";
import {
  buildConversationResponseDecisionAudit,
  type ConversationResponseDecisionAudit,
} from "./response-decision-audit";

export type ConversationResponseDecisionAnalysis = {
  decision: ConversationResponseDecision;
  audit: ConversationResponseDecisionAudit;
};

export function analyzeConversationResponseDecisionAnalysis(
  messages: ConversationMessage[],
): ConversationResponseDecisionAnalysis | null {
  const plan = analyzeConversationResponsePlan(messages);

  if (!plan) {
    return null;
  }

  const decision = analyzeConversationResponseDecision(plan);

  return {
    decision,
    audit: buildConversationResponseDecisionAudit(decision),
  };
}
