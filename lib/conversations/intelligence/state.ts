import type {
  ConversationAnalysis,
  ConversationIntent,
  ConversationMessage,
} from "./types";
import { analyzeLatestConversationMessage } from "./classifier";

export const CONVERSATION_STATES = [
  "NEW",
  "ACTIVE",
  "APPOINTMENT_REQUESTED",
  "CALLBACK_REQUESTED",
  "STOPPED",
  "NOT_INTERESTED",
  "REVIEW",
] as const;

export type ConversationState = (typeof CONVERSATION_STATES)[number];

export type ConversationStateAnalysis = {
  businessId: string;
  conversationId: string;
  state: ConversationState;
  inboundMessageCount: number;
  intentCounts: Partial<Record<ConversationIntent, number>>;
  latest: ConversationAnalysis | null;
  needsHumanReview: boolean;
  reasons: string[];
};

function countIntents(messages: ConversationMessage[]) {
  const counts: Partial<Record<ConversationIntent, number>> = {};

  for (const message of messages) {
    if (message.role !== "USER") continue;

    const intent = analyzeLatestConversationMessage([message])?.result.intent;
    if (!intent) continue;

    counts[intent] = (counts[intent] ?? 0) + 1;
  }

  return counts;
}

function stateFromLatest(latest: ConversationAnalysis | null): ConversationState {
  if (!latest) return "NEW";

  switch (latest.result.intent) {
    case "STOP":
      return "STOPPED";
    case "NOT_INTERESTED":
      return "NOT_INTERESTED";
    case "REQUEST_APPOINTMENT":
      return "APPOINTMENT_REQUESTED";
    case "REQUEST_CALLBACK":
      return "CALLBACK_REQUESTED";
    case "UNKNOWN":
      return "REVIEW";
    default:
      return "ACTIVE";
  }
}

export function analyzeConversationState(
  messages: ConversationMessage[],
): ConversationStateAnalysis | null {
  const firstMessage = messages[0];
  if (!firstMessage) return null;

  const latest = analyzeLatestConversationMessage(messages);
  const inboundMessageCount = messages.filter((message) => message.role === "USER").length;
  const intentCounts = countIntents(messages);
  const state = stateFromLatest(latest);

  const reasons: string[] = [];
  if (state === "STOPPED") reasons.push("The latest inbound reply requested that contact stop.");
  if (state === "NOT_INTERESTED") reasons.push("The latest inbound reply indicates the prospect is not interested.");
  if (state === "APPOINTMENT_REQUESTED") reasons.push("The latest inbound reply requests an appointment or meeting.");
  if (state === "CALLBACK_REQUESTED") reasons.push("The latest inbound reply requests a callback or later contact.");
  if (state === "REVIEW") reasons.push("The latest inbound reply could not be classified safely.");
  if (state === "ACTIVE") reasons.push("The latest inbound reply supports continuing the conversation.");
  if (state === "NEW") reasons.push("No inbound reply has been received yet.");

  const unknownCount = intentCounts.UNKNOWN ?? 0;
  const objectionCount = intentCounts.OBJECTION ?? 0;
  const needsHumanReview = state === "REVIEW" || unknownCount >= 2 || objectionCount >= 2;

  if (unknownCount >= 2) {
    reasons.push("Multiple inbound replies could not be classified reliably.");
  }
  if (objectionCount >= 2) {
    reasons.push("Repeated objections indicate that human review may be useful.");
  }

  return {
    businessId: firstMessage.businessId,
    conversationId: firstMessage.conversationId,
    state,
    inboundMessageCount,
    intentCounts,
    latest,
    needsHumanReview,
    reasons,
  };
}
