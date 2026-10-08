export const CONVERSATION_STATUSES = ["OPEN", "QUALIFIED", "BOOKED", "CLOSED"] as const;

export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];

export type ConversationMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  title: string;
  contact: string;
  leadId?: string;
  status: ConversationStatus;
  messages: ConversationMessage[];
  createdAt: string;
  updatedAt: string;
};
