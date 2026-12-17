export type DemandType = "BUSINESS" | "CONSUMER" | "UNKNOWN";
export type IntentType = "PROCUREMENT" | "QUOTE_REQUEST" | "BOOKING_REQUEST" | "SERVICE_REQUEST" | "PRODUCT_INTEREST" | "UNSPECIFIED";
export type OpportunityIntelligenceInput = {
  title?: string;
  summary?: string;
  description?: string;
  serviceIntent?: string;
  email?: string;
  phone?: string;
  sourceId?: string;
  sourceReference?: string;
  evidenceKind?: "INBOUND_EVENT" | "USER_PROVIDED" | "PUBLIC_SOURCE" | string;
  sourceUrl?: string;
  publishedAt?: string;
};
export function normalizeOpportunityText(value: unknown): string;
export function classifyDemand(input?: OpportunityIntelligenceInput): {
  demandType: DemandType;
  intentType: IntentType;
  classificationConfidence: number;
  intentConfidence: number;
  reasons: string[];
};
export function assessEvidence(input?: OpportunityIntelligenceInput): {
  quality: "FIRST_PARTY_INBOUND" | "USER_PROVIDED_UNVERIFIED" | "LINKED_PUBLIC_SOURCE_UNVERIFIED" | "PUBLIC_SOURCE_WITHOUT_LINK" | "SYNTHETIC_DEMO" | "INSUFFICIENT";
  confidence: number;
  reason: string;
};
export function scoreOpportunity(input?: OpportunityIntelligenceInput, options?: { now?: string }): {
  score: number;
  demandType: DemandType;
  intentType: IntentType;
  evidenceQuality: string;
  classificationConfidence: number;
  intentConfidence: number;
  scoreBreakdown: Array<{ key: string; weight: number; value: number; points: number; reason: string }>;
  reasons: string[];
  limitations: string[];
};
export function buildOpportunityIdentityKeys(input?: OpportunityIntelligenceInput): string[];
export function findPotentialDuplicate(candidate: OpportunityIntelligenceInput, existing?: OpportunityIntelligenceInput[]): {
  duplicate: boolean;
  matchedBy: string[];
};
