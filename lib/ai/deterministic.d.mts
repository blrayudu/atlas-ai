import type { BusinessSettings } from "@/lib/settings/types";
import type { DemoLead } from "@/lib/demo/types";

export type AIProviderKind = "deterministic" | "gemini";

export function resolveAIProviderKind(
  env?: Record<string, string | undefined>,
): AIProviderKind;

export function runDeterministicReceptionist(input: {
  message: string;
  lead?: Partial<DemoLead>;
  business?: Partial<BusinessSettings>;
}): { reply: string; lead: Partial<DemoLead>; readyToCapture: boolean };
