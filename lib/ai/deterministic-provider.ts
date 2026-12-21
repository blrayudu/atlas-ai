import { runDeterministicReceptionist } from "./deterministic.mjs";
import type { AIProvider, AIReceptionistInput, AIReceptionistResult } from "./types";

/**
 * Default AI provider: deterministic, zero-cost, no API key, no network.
 * Used whenever no optional LLM key is configured, and as the fallback if
 * an optional provider fails.
 */
export class DeterministicProvider implements AIProvider {
  async generateReceptionistResponse(
    input: AIReceptionistInput,
  ): Promise<AIReceptionistResult> {
    const result = runDeterministicReceptionist({
      message: input.message,
      lead: input.lead,
      business: input.business,
    });
    return {
      reply: result.reply,
      lead: result.lead,
      provider: "deterministic",
      usedFallback: false,
    };
  }
}
