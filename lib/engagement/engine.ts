import type { QualificationDecision } from "@/lib/qualification";
import type { Opportunity } from "@/lib/opportunities";
import type { EngagementInput, EngagementPolicy, EngagementReadinessResult } from "./types";

export const defaultEngagementPolicy = (): EngagementPolicy => ({
  enabled: false,
  allowedDecisions: ["HOT", "QUALIFIED"],
  requireContactable: true,
  requireIdentity: true,
  requireSourceEvidence: true,
  requireManualApproval: true,
  maxActionsPerRun: 10,
});

export function evaluateEngagementReadiness({ opportunity, qualificationDecision, policy }: EngagementInput): EngagementReadinessResult {
  const blockers: string[] = [];
  const reasons: string[] = [];

  if (!policy.enabled) blockers.push("Engagement automation is disabled.");
  if (!policy.allowedDecisions.includes(qualificationDecision)) blockers.push(`Qualification decision ${qualificationDecision} is not allowed for engagement.`);
  if (policy.requireContactable && opportunity.contactability !== "CONTACTABLE") blockers.push("Opportunity is not contactable.");
  if (policy.requireIdentity && !opportunity.name && !opportunity.email && !opportunity.phone) blockers.push("No usable identity or contact field is available.");
  if (policy.requireSourceEvidence && opportunity.evidence.length === 0) blockers.push("No source evidence is attached to the opportunity.");

  if (opportunity.contactability === "DO_NOT_CONTACT") {
    return { opportunityId: opportunity.id, readiness: "DO_NOT_CONTACT", qualificationDecision, reasons: ["Opportunity is explicitly marked DO_NOT_CONTACT."], blockers: [] };
  }

  if (qualificationDecision === "HOT" || qualificationDecision === "QUALIFIED") reasons.push(`Qualification decision ${qualificationDecision} is eligible under the current policy.`);
  if (opportunity.email) reasons.push("Email is available as a prepared channel.");
  else if (opportunity.phone) reasons.push("Phone is available as a prepared channel.");
  else if (opportunity.name) reasons.push("Identity is available, but no direct contact channel is present.");

  if (blockers.length) return { opportunityId: opportunity.id, readiness: "BLOCKED", qualificationDecision, reasons, blockers };
  if (policy.requireManualApproval) return { opportunityId: opportunity.id, readiness: "NEEDS_REVIEW", qualificationDecision, reasons, blockers: ["Manual approval is required before any engagement action."] };
  return { opportunityId: opportunity.id, readiness: "READY", qualificationDecision, reasons, blockers };
}

export function selectEngagementChannel(opportunity: Opportunity): "EMAIL" | "PHONE" | "WHATSAPP" | "NONE" {
  if (opportunity.email) return "EMAIL";
  if (opportunity.phone) return "PHONE";
  return "NONE";
}

export function prepareEngagement(input: EngagementInput, businessId: string) {
  const result = evaluateEngagementReadiness(input);
  return {
    opportunityId: input.opportunity.id,
    businessId,
    preparedAt: new Date().toISOString(),
    readiness: result.readiness,
    channel: selectEngagementChannel(input.opportunity),
    recipient: input.opportunity.email ?? input.opportunity.phone ?? null,
    sourceUrl: input.opportunity.sourceUrl ?? null,
    requiresApproval: input.policy.requireManualApproval || result.readiness !== "READY",
  };
}
