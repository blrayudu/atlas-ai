export const OPPORTUNITY_STATUSES = [
  "DISCOVERED",
  "REVIEWED",
  "CONTACTABLE",
  "ENGAGED",
  "QUALIFYING",
  "QUALIFIED",
  "HOT",
  "BOOKED",
  "CONVERTED",
  "DUPLICATE",
  "INVALID",
  "LOST",
  "DO_NOT_CONTACT",
] as const;

export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];

export const OPPORTUNITY_SIGNAL_TYPES = [
  "SERVICE_RELEVANCE",
  "GEOGRAPHIC_FIT",
  "CUSTOMER_FIT",
  "BUYING_INTENT",
  "RECENCY",
  "SOURCE_CONFIDENCE",
  "IDENTITY_CONFIDENCE",
  "CONTACTABILITY",
] as const;

export type OpportunitySignalType = (typeof OPPORTUNITY_SIGNAL_TYPES)[number];

export type OpportunitySignal = {
  type: OpportunitySignalType;
  score: number;
  reason: string;
};

export type OpportunityEvidence = {
  id: string;
  kind: "SOURCE_CONTENT" | "USER_PROVIDED" | "API_RESULT" | "INBOUND_EVENT";
  summary: string;
  sourceUrl?: string;
  capturedAt: string;
};

export type OpportunitySource = {
  id: string;
  type: "CUSTOMER_IMPORT" | "OFFICIAL_API" | "LICENSED_DATA" | "PUBLIC_WEB" | "WEBSITE" | "EMAIL" | "WHATSAPP" | "OTHER";
  name: string;
  externalId?: string;
};

export type Opportunity = {
  id: string;
  businessId: string;
  status: OpportunityStatus;
  source: OpportunitySource;
  sourceReference?: string;
  sourceUrl?: string;
  discoveredAt: string;
  updatedAt: string;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  serviceIntent?: string;
  summary: string;
  signals: OpportunitySignal[];
  evidence: OpportunityEvidence[];
  score: number;
  scoreExplanation: string;
  duplicateKey?: string;
  leadId?: string;
  contactability: "UNKNOWN" | "CONTACTABLE" | "NOT_CONTACTABLE" | "DO_NOT_CONTACT";
};

export type OpportunityFilters = {
  status?: OpportunityStatus | "ALL";
  search?: string;
};

export type OpportunityToLeadInput = {
  opportunityId: string;
  leadId: string;
};
