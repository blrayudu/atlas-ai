import { runReceptionist } from "@/lib/demo/engine";
import type { BusinessSettings } from "@/lib/settings/types";
import { getAIProvider } from "@/lib/ai/provider";
import type { AIMessage, AIReceptionistInput, AIReceptionistResult } from "@/lib/ai/types";

const provider = getAIProvider();

export async function generateReceptionistResponse(input: AIReceptionistInput): Promise<AIReceptionistResult> {
  try {
    return await provider.generateReceptionistResponse(input);
  } catch {
    const fallback = runReceptionist({ message: input.message, lead: input.lead });
    return {
      reply: fallback.reply,
      lead: fallback.lead,
      provider: "deterministic-fallback",
      usedFallback: true,
    };
  }
}

export function buildReceptionistInput(input: {
  message: string;
  history: AIMessage[];
  lead?: AIReceptionistInput["lead"];
  business: BusinessSettings;
}): AIReceptionistInput {
  return input;
}
