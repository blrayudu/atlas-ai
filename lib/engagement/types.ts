import type { QualificationDecision } from "@/lib/qualification";
import type { Opportunity } from "@/lib/opportunities";

export const ENGAGEMENT_READINESS = [
  "READY",
  "NEEDS_REVIEW",
  "BLOCKED",
  "DO_NOT_CONTACT",
] as const;

export type EngagementReadiness = (typeof ENGAGEMENT_READINESS)[number];

export type EngagementPolicy = {
  enabled: boolean;
  allowedDecisions: QualificationDecision[];
  requireContactable: boolean;
  requireIdentity: boolean;
  requireSourceEvidence: boolean;
  requireManualApproval: boolean;
  maxActionsPerRun: number;
};

export type EngagementReadinessResult = {
  opportunityId: string;
  readiness: EngagementReadiness;
  qualificationDecision: QualificationDecision;
  reasons: string[];
  blockers: string[];
};

export type EngagementPreparation = {
  opportunityId: string;
  businessId: string;
  preparedAt: string;
  readiness: EngagementReadiness;
  channel: "EMAIL" | "PHONE" | "WHATSAPP" | "NONE";
  recipient: string | null;
  sourceUrl: string | null;
  requiresApproval: boolean;
};

export type EngagementInput = {
  opportunity: Opportunity;
  qualificationDecision: QualificationDecision;
  policy: EngagementPolicy;
};
