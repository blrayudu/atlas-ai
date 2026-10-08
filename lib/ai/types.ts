import type { BusinessSettings } from "@/lib/settings/types";
import type { DemoLead } from "@/lib/demo/types";

export type AIMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AIReceptionistInput = {
  message: string;
  history: AIMessage[];
  lead?: Partial<DemoLead>;
  business: BusinessSettings;
};

export type AIReceptionistResult = {
  reply: string;
  lead: Partial<DemoLead>;
  provider: string;
  usedFallback: boolean;
};

export interface AIProvider {
  generateReceptionistResponse(input: AIReceptionistInput): Promise<AIReceptionistResult>;
}
