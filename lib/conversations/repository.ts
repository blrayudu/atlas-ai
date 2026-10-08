import type { Conversation, ConversationMessage, ConversationStatus } from "@/lib/conversations/types";

export const CONVERSATIONS_STORAGE_KEY = "atlas-conversations";

function isBrowser() {
  return typeof window !== "undefined";
}

export function getConversations(): Conversation[] {
  if (!isBrowser()) return [];

  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function saveConversation(conversation: Conversation) {
  if (!isBrowser()) return;
  const conversations = getConversations().filter((item) => item.id !== conversation.id);
  window.localStorage.setItem(
    CONVERSATIONS_STORAGE_KEY,
    JSON.stringify([conversation, ...conversations]),
  );
}

export function getConversation(id: string) {
  return getConversations().find((conversation) => conversation.id === id);
}

export function upsertConversationMessage(
  conversation: Conversation,
  message: ConversationMessage,
  status?: ConversationStatus,
) {
  const next: Conversation = {
    ...conversation,
    messages: [...conversation.messages, message],
    status: status ?? conversation.status,
    updatedAt: message.createdAt,
  };
  saveConversation(next);
  return next;
}
