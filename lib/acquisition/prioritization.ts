import type { Opportunity } from "@/lib/opportunities";
import { evaluateQualification } from "@/lib/qualification";
import type {
  IdealCustomerProfile,
  QualificationPolicy,
  QualificationResult,
} from "@/lib/qualification";

export type OpportunityPriorityBand =
  | "HOT"
  | "QUALIFIED"
  | "QUALIFYING"
  | "REVIEW"
  | "BLOCKED";

export type PrioritizedOpportunity = {
  opportunity: Opportunity;
  qualification: QualificationResult;
  priorityScore: number;
  band: OpportunityPriorityBand;
  eligibleForEngagement: boolean;
};

export type OpportunityPrioritizationRequest = {
  businessId: string;
  opportunities: Opportunity[];
  profile: IdealCustomerProfile;
  qualificationPolicy?: QualificationPolicy;
  limit?: number;
};

const DECISION_WEIGHT: Record<QualificationResult["decision"], number> = {
  HOT: 40,
  QUALIFIED: 30,
  QUALIFYING: 20,
  REVIEW: 10,
  DO_NOT_CONTACT: 0,
  INVALID: 0,
};

function bandForDecision(decision: QualificationResult["decision"]): OpportunityPriorityBand {
  if (decision === "HOT") return "HOT";
  if (decision === "QUALIFIED") return "QUALIFIED";
  if (decision === "QUALIFYING") return "QUALIFYING";
  if (decision === "REVIEW") return "REVIEW";
  return "BLOCKED";
}

function isEngagementEligible(opportunity: Opportunity, qualification: QualificationResult) {
  return (
    ["HOT", "QUALIFIED"].includes(qualification.decision) &&
    opportunity.contactability === "CONTACTABLE" &&
    !["DO_NOT_CONTACT", "INVALID", "DUPLICATE", "LOST"].includes(opportunity.status)
  );
}

function buildPriorityScore(
  opportunity: Opportunity,
  qualification: QualificationResult,
) {
  return DECISION_WEIGHT[qualification.decision] + qualification.qualificationScore;
}

export function prioritizeOpportunities(
  request: OpportunityPrioritizationRequest,
): PrioritizedOpportunity[] {
  const { businessId, opportunities } = request;

  if (opportunities.some((opportunity) => opportunity.businessId !== businessId)) {
    throw new Error("Opportunity tenant mismatch.");
  }

  const prioritized = opportunities.map((opportunity) => {
    const qualification = evaluateQualification({
      opportunity,
      profile: request.profile,
      policy: request.qualificationPolicy,
    });

    return {
      opportunity,
      qualification,
      priorityScore: buildPriorityScore(opportunity, qualification),
      band: bandForDecision(qualification.decision),
      eligibleForEngagement: isEngagementEligible(opportunity, qualification),
    };
  });

  prioritized.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    if (b.opportunity.score !== a.opportunity.score) return b.opportunity.score - a.opportunity.score;
    return b.opportunity.discoveredAt.localeCompare(a.opportunity.discoveredAt);
  });

  const limit = request.limit === undefined ? prioritized.length : Math.max(0, Math.floor(request.limit));
  return prioritized.slice(0, limit);
}
