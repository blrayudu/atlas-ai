import { findDuplicateOpportunity, getOpportunity, saveOpportunity, updateOpportunityStatus } from "./repository";
import { scoreOpportunity } from "./scoring";
import type { Opportunity, OpportunityEvidence, OpportunitySignal, OpportunitySource, OpportunityStatus } from "./types";

export * from "./types";
export * from "./repository";
export * from "./scoring";

export type CreateOpportunityInput = Omit<Opportunity, "id" | "status" | "score" | "scoreExplanation" | "updatedAt"> & {
  status?: OpportunityStatus;
};

export function createOpportunity(input: CreateOpportunityInput) {
  const scored = scoreOpportunity(input.signals);
  const now = new Date().toISOString();
  const opportunity: Opportunity = {
    ...input,
    id: crypto.randomUUID(),
    status: input.status ?? "DISCOVERED",
    score: scored.score,
    scoreExplanation: scored.explanation,
    updatedAt: now,
  };

  return saveOpportunity(opportunity);
}

export function markOpportunityReviewed(id: string, businessId: string) {
  return updateOpportunityStatus(id, "REVIEWED", businessId);
}

export function markOpportunityContactable(id: string, businessId: string) {
  return updateOpportunityStatus(id, "CONTACTABLE", businessId);
}

export function convertOpportunityToLead(id: string, businessId: string, leadId: string) {
  const opportunity = getOpportunity(id, businessId);
  if (!opportunity) return null;

  if (["DUPLICATE", "INVALID", "DO_NOT_CONTACT", "LOST"].includes(opportunity.status)) {
    return null;
  }

  return saveOpportunity({
    ...opportunity,
    leadId,
    status: "QUALIFYING",
    updatedAt: new Date().toISOString(),
  });
}

export function detectDuplicate(
  businessId: string,
  duplicateKey: string,
) {
  return findDuplicateOpportunity(duplicateKey, businessId);
}

export function buildOpportunityScore(
  signals: OpportunitySignal[],
  evidence: OpportunityEvidence[],
  source: OpportunitySource,
) {
  const scored = scoreOpportunity(signals);

  return {
    ...scored,
    evidenceCount: evidence.length,
    sourceType: source.type,
  };
}
