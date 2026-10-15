import type { Opportunity } from "@/lib/opportunities/types";

export type RevenueOnboardingState = {
  businessId: string;
  opportunityCount: number;
  qualifiedOpportunityCount: number;
  convertedOpportunityCount: number;
  nextAction: "DISCOVER" | "QUALIFY" | "CONVERT" | "TRACK_REVENUE";
};

export function summarizeRevenueOnboarding(
  businessId: string,
  opportunities: Opportunity[],
): RevenueOnboardingState {
  const scoped = opportunities.filter((opportunity) => opportunity.businessId === businessId);
  const qualifiedOpportunityCount = scoped.filter(
    (opportunity) => opportunity.status === "QUALIFIED",
  ).length;
  const convertedOpportunityCount = scoped.filter(
    (opportunity) => opportunity.status === "CONVERTED",
  ).length;

  let nextAction: RevenueOnboardingState["nextAction"] = "DISCOVER";
  if (scoped.length > 0) nextAction = "QUALIFY";
  if (qualifiedOpportunityCount > 0) nextAction = "CONVERT";
  if (convertedOpportunityCount > 0) nextAction = "TRACK_REVENUE";

  return {
    businessId,
    opportunityCount: scoped.length,
    qualifiedOpportunityCount,
    convertedOpportunityCount,
    nextAction,
  };
}
