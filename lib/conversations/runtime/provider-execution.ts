import type {
  CommunicationMessage,
  CommunicationProvider,
  CommunicationSendResult,
} from "@/lib/communication/types";
import type { ConversationOutboundRuntimeRequest } from "./outbound-runtime";
import { buildConversationProviderExecutionIdentity } from "./provider-execution-identity";
import { evaluateConversationProviderExecutionIdempotency } from "./provider-execution-idempotency";

export type ConversationProviderExecutionInput = {
  request: ConversationOutboundRuntimeRequest;
  message: CommunicationMessage;
  executedKeys?: readonly string[];
};

export type ConversationProviderExecutionResult = {
  businessId: string;
  conversationId: string;
  executed: boolean;
  outcome: "SENT" | "BLOCKED" | "REVIEW" | "WAIT_FOR_RESPONSE";
  result: CommunicationSendResult | null;
  reasons: string[];
};

export async function executeConversationOutbound(
  provider: CommunicationProvider,
  input: ConversationProviderExecutionInput,
): Promise<ConversationProviderExecutionResult> {
  const { request, message } = input;
  const reasons = [...request.reasons];

  if (!request.executionApproved || request.outcome !== "EXECUTABLE") {
    reasons.push("Communication provider execution requires an explicitly approved executable runtime request.");

    return {
      businessId: request.businessId,
      conversationId: request.conversationId,
      executed: false,
      outcome:
        request.outcome === "WAIT_FOR_RESPONSE"
          ? "WAIT_FOR_RESPONSE"
          : request.outcome === "REVIEW"
            ? "REVIEW"
            : "BLOCKED",
      result: null,
      reasons,
    };
  }

  if (message.businessId !== request.businessId) {
    reasons.push("Communication message business scope does not match the approved runtime request.");

    return {
      businessId: request.businessId,
      conversationId: request.conversationId,
      executed: false,
      outcome: "REVIEW",
      result: null,
      reasons,
    };
  }

  if (!message.body.trim() || !message.recipient.trim()) {
    reasons.push("Communication provider execution requires a recipient and non-empty message body.");

    return {
      businessId: request.businessId,
      conversationId: request.conversationId,
      executed: false,
      outcome: "REVIEW",
      result: null,
      reasons,
    };
  }

  if (message.channel !== provider.channel) {
    reasons.push("Communication provider channel does not match the outbound message channel.");

    return {
      businessId: request.businessId,
      conversationId: request.conversationId,
      executed: false,
      outcome: "REVIEW",
      result: null,
      reasons,
    };
  }

  const identity = buildConversationProviderExecutionIdentity(
    message,
    request.conversationId,
  );
  const idempotency = evaluateConversationProviderExecutionIdempotency(
    identity,
    input.executedKeys,
  );

  if (idempotency.duplicate) {
    reasons.push(idempotency.reason);

    return {
      businessId: request.businessId,
      conversationId: request.conversationId,
      executed: false,
      outcome: "BLOCKED",
      result: null,
      reasons,
    };
  }

  const result = await provider.send(message);
  reasons.push("Communication provider execution completed for the explicitly approved outbound request.");

  return {
    businessId: request.businessId,
    conversationId: request.conversationId,
    executed: true,
    outcome: "SENT",
    result,
    reasons,
  };
}
