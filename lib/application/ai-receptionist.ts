import type { BusinessSettings } from "@/lib/settings/types";
import { getAIProvider, getDeterministicProvider } from "@/lib/ai/provider";
import type { AIMessage, AIReceptionistInput, AIReceptionistResult } from "@/lib/ai/types";

export async function generateReceptionistResponse(input: AIReceptionistInput): Promise<AIReceptionistResult> {
  try {
    return await getAIProvider().generateReceptionistResponse(input);
  } catch {
    // Optional provider failed (e.g. Gemini quota/network): fall back to the
    // deterministic engine so the receptionist keeps working at zero cost.
    const fallback = await getDeterministicProvider().generateReceptionistResponse(input);
    return { ...fallback, provider: "deterministic-fallback", usedFallback: true };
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
