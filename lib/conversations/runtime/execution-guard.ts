import type { ConversationOutboundRuntimeRequest } from "./outbound-runtime";

const reservedExecutionKeys = new Set<string>();

export type ConversationExecutionGuardResult = {
  allowed: boolean;
  key: string;
  reason: string;
};

export function buildConversationExecutionKey(
  request: ConversationOutboundRuntimeRequest,
): string {
  return [
    request.businessId,
    request.conversationId,
    request.outcome,
    request.content?.trim() ?? "",
  ].join(":");
}

export function reserveConversationExecution(
  request: ConversationOutboundRuntimeRequest,
): ConversationExecutionGuardResult {
  const key = buildConversationExecutionKey(request);

  if (reservedExecutionKeys.has(key)) {
    return {
      allowed: false,
      key,
      reason: "Duplicate outbound execution is blocked by the execution guard.",
    };
  }

  reservedExecutionKeys.add(key);

  return {
    allowed: true,
    key,
    reason: "Outbound execution key was reserved for this runtime request.",
  };
}

export function releaseConversationExecution(key: string): void {
  reservedExecutionKeys.delete(key);
}
