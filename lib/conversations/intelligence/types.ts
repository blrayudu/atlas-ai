export const CONVERSATION_INTENTS = [
  "INTERESTED",
  "QUESTION",
  "OBJECTION",
  "NOT_INTERESTED",
  "REQUEST_CALLBACK",
  "REQUEST_APPOINTMENT",
  "STOP",
  "UNKNOWN",
] as const;

export type ConversationIntent = (typeof CONVERSATION_INTENTS)[number];

export const CONVERSATION_ACTIONS = [
  "CONTINUE_CONVERSATION",
  "ANSWER_QUESTION",
  "HANDLE_OBJECTION",
  "FOLLOW_UP_LATER",
  "BOOK_APPOINTMENT",
  "STOP_CONTACT",
  "WAIT_FOR_RESPONSE",
  "REVIEW",
] as const;

export type ConversationAction = (typeof CONVERSATION_ACTIONS)[number];

export type ConversationMessage = {
  id: string;
  businessId: string;
  conversationId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: string;
};

export type ConversationIntentResult = {
  intent: ConversationIntent;
  confidence: number;
  reasons: string[];
  recommendedAction: ConversationAction;
};

export type ConversationAnalysis = {
  businessId: string;
  conversationId: string;
  latestMessageId: string;
  result: ConversationIntentResult;
};
