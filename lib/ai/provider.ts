import { DeterministicProvider } from "./deterministic-provider";
import { resolveAIProviderKind } from "./deterministic.mjs";
import { GeminiProvider } from "./gemini";
import type { AIProvider } from "./types";

/**
 * Provider selection: deterministic by default (zero mandatory paid APIs).
 * Gemini is used only when GEMINI_API_KEY is configured, and
 * ATLAS_AI_PROVIDER=deterministic forces the free engine even then.
 */
export function getAIProvider(): AIProvider {
  return resolveAIProviderKind(process.env) === "gemini"
    ? new GeminiProvider()
    : new DeterministicProvider();
}

export function getDeterministicProvider(): AIProvider {
  return new DeterministicProvider();
}
