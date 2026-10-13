import type { ConversationResponseDecision } from "../intelligence/response-decision";

export const CONVERSATION_RUNTIME_OUTCOMES = [
  "GENERATED",
  "BLOCKED",
  "REVIEW",
  "WAIT_FOR_RESPONSE",
] as const;

export type ConversationRuntimeOutcome =
  (typeof CONVERSATION_RUNTIME_OUTCOMES)[number];

export type ConversationResponseCandidate = {
  businessId: string;
  conversationId: string;
  action: ConversationResponseDecision["action"];
  objective: string;
  outcome: ConversationRuntimeOutcome;
  content: string | null;
  reasons: string[];
};
