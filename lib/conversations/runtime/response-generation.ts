import type {
  AIMessage,
  AIProvider,
  AIReceptionistResult,
} from "@/lib/ai/types";
import type { BusinessSettings } from "@/lib/settings/types";
import type { ConversationResponseDecision } from "../intelligence/response-decision";

export type ConversationResponseGenerationInput = {
  decision: ConversationResponseDecision;
  message: string;
  history: AIMessage[];
  business: BusinessSettings;
};

export type ConversationResponseGenerationResult = {
  decision: ConversationResponseDecision;
  generated: boolean;
  result: AIReceptionistResult | null;
  reason: string;
};

export async function generateConversationResponse(
  provider: AIProvider,
  input: ConversationResponseGenerationInput,
): Promise<ConversationResponseGenerationResult> {
  const { decision } = input;

  if (decision.requiresHumanReview || decision.action === "REVIEW") {
    return {
      decision,
      generated: false,
      result: null,
      reason: "Human review is required before response generation.",
    };
  }

  if (decision.action === "STOP_CONTACT") {
    return {
      decision,
      generated: false,
      result: null,
      reason: "Response generation is blocked because contact has been stopped.",
    };
  }

  if (decision.action === "WAIT_FOR_RESPONSE") {
    return {
      decision,
      generated: false,
      result: null,
      reason: "Response generation is deferred until the prospect responds.",
    };
  }

  const result = await provider.generateReceptionistResponse({
    message: input.message,
    history: input.history,
    business: input.business,
  });

  return {
    decision,
    generated: Boolean(result.reply.trim()),
    result,
    reason: result.reply.trim()
      ? "Response generation completed for the eligible conversation action."
      : "The response provider returned empty content; no response is generated.",
  };
}
