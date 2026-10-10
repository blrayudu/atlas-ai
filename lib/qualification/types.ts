import type { Opportunity, OpportunitySignalType } from "@/lib/opportunities";

export const QUALIFICATION_DECISIONS = [
  "REVIEW",
  "QUALIFYING",
  "QUALIFIED",
  "HOT",
  "DO_NOT_CONTACT",
  "INVALID",
] as const;

export type QualificationDecision = (typeof QUALIFICATION_DECISIONS)[number];

export type IdealCustomerProfile = {
  serviceKeywords: string[];
  locations: string[];
  customerTypes: string[];
  minFitScore: number;
  minIntentScore: number;
  minQualificationScore: number;
  hotScore: number;
};

export type QualificationPolicy = {
  requiredSignals?: OpportunitySignalType[];
  requireContactable?: boolean;
  requireIdentity?: boolean;
};

export type QualificationInput = {
  opportunity: Opportunity;
  profile: IdealCustomerProfile;
  policy?: QualificationPolicy;
};

export type QualificationResult = {
  opportunityId: string;
  decision: QualificationDecision;
  fitScore: number;
  intentScore: number;
  qualificationScore: number;
  reasons: string[];
  missingRequirements: string[];
};
