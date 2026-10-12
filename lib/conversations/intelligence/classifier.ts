import type {
  ConversationAction,
  ConversationAnalysis,
  ConversationIntent,
  ConversationIntentResult,
  ConversationMessage,
} from "./types";

type IntentRule = {
  intent: ConversationIntent;
  action: ConversationAction;
  patterns: RegExp[];
  reason: string;
};

const RULES: IntentRule[] = [
  {
    intent: "STOP",
    action: "STOP_CONTACT",
    patterns: [
      /\bstop\b/i,
      /\bunsubscribe\b/i,
      /\bdo not contact\b/i,
      /\bdon't contact\b/i,
      /\bremove me\b/i,
    ],
    reason: "The reply explicitly asks Atlas to stop contact.",
  },
  {
    intent: "REQUEST_APPOINTMENT",
    action: "BOOK_APPOINTMENT",
    patterns: [
      /\bbook\b/i,
      /\bappointment\b/i,
      /\bschedule\b/i,
      /\bset up (a|an)?\s*(call|meeting|visit)\b/i,
    ],
    reason: "The reply asks to schedule or book the next step.",
  },
  {
    intent: "REQUEST_CALLBACK",
    action: "FOLLOW_UP_LATER",
    patterns: [
      /\bcall me\b/i,
      /\bcall back\b/i,
      /\bcallback\b/i,
      /\bring me\b/i,
      /\bcontact me later\b/i,
    ],
    reason: "The reply requests a callback or later contact.",
  },
  {
    intent: "NOT_INTERESTED",
    action: "STOP_CONTACT",
    patterns: [
      /\bnot interested\b/i,
      /\bno thanks\b/i,
      /\bno thank you\b/i,
      /\bnot for me\b/i,
      /\bpass for now\b/i,
    ],
    reason: "The reply indicates that the prospect is not interested.",
  },
  {
    intent: "OBJECTION",
    action: "HANDLE_OBJECTION",
    patterns: [
      /\btoo expensive\b/i,
      /\btoo costly\b/i,
      /\bcan't afford\b/i,
      /\bdo not have the budget\b/i,
      /\bnot sure\b/i,
      /\bconcerned\b/i,
      /\bworried\b/i,
      /\bwhy should i\b/i,
    ],
    reason: "The reply raises a concern, hesitation, or purchase objection.",
  },
  {
    intent: "QUESTION",
    action: "ANSWER_QUESTION",
    patterns: [/[?]$/m, /\bhow much\b/i, /\bwhat is\b/i, /\bwhat's\b/i, /\bwhen can\b/i, /\bwhere is\b/i, /\bhow does\b/i, /\bcan you tell me\b/i],
    reason: "The reply contains a direct question or information request.",
  },
  {
    intent: "INTERESTED",
    action: "CONTINUE_CONVERSATION",
    patterns: [
      /\binterested\b/i,
      /\bsounds good\b/i,
      /\bthat works\b/i,
      /\bi'd like\b/i,
      /\bwould like\b/i,
      /\blet's do it\b/i,
      /\byes\b/i,
    ],
    reason: "The reply signals positive interest in continuing.",
  },
];

export function classifyConversationIntent(content: string): ConversationIntentResult {
  const normalized = content.trim();

  if (!normalized) {
    return {
      intent: "UNKNOWN",
      confidence: 0,
      reasons: ["The message is empty."],
      recommendedAction: "REVIEW",
    };
  }

  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(normalized))) {
      return {
        intent: rule.intent,
        confidence: rule.intent === "QUESTION" ? 0.8 : 0.9,
        reasons: [rule.reason],
        recommendedAction: rule.action,
      };
    }
  }

  return {
    intent: "UNKNOWN",
    confidence: 0.2,
    reasons: ["No supported intent pattern matched the reply."],
    recommendedAction: "REVIEW",
  };
}

export function analyzeLatestConversationMessage(
  messages: ConversationMessage[],
): ConversationAnalysis | null {
  const latestInbound = [...messages]
    .filter((message) => message.role === "USER")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .at(-1);

  if (!latestInbound) return null;

  return {
    businessId: latestInbound.businessId,
    conversationId: latestInbound.conversationId,
    latestMessageId: latestInbound.id,
    result: classifyConversationIntent(latestInbound.content),
  };
}
