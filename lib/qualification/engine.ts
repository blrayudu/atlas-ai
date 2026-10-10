import { convertOpportunityToLead } from "@/lib/opportunities";
import type { Opportunity } from "@/lib/opportunities";
import { scoreQualification } from "./scoring";
import type { IdealCustomerProfile, QualificationInput, QualificationPolicy, QualificationResult } from "./types";

const DEFAULT_POLICY: QualificationPolicy = {
  requireContactable: true,
  requireIdentity: true,
};

function hasSignal(opportunity: Opportunity, type: Opportunity["signals"][number]["type"]) {
  return opportunity.signals.some((signal) => signal.type === type);
}

export function evaluateQualification(input: QualificationInput): QualificationResult {
  const { opportunity, profile } = input;
  const policy = { ...DEFAULT_POLICY, ...input.policy };
  const scores = scoreQualification(opportunity, profile);
  const reasons: string[] = [];
  const missingRequirements: string[] = [];

  if (scores.fitScore >= profile.minFitScore) {
    reasons.push(`Fit score ${scores.fitScore} meets the ${profile.minFitScore} threshold.`);
  } else {
    missingRequirements.push(`Fit score ${scores.fitScore} is below ${profile.minFitScore}.`);
  }

  if (scores.intentScore >= profile.minIntentScore) {
    reasons.push(`Intent score ${scores.intentScore} meets the ${profile.minIntentScore} threshold.`);
  } else {
    missingRequirements.push(`Intent score ${scores.intentScore} is below ${profile.minIntentScore}.`);
  }

  if (policy.requireContactable && opportunity.contactability === "DO_NOT_CONTACT") {
    return {
      opportunityId: opportunity.id,
      decision: "DO_NOT_CONTACT",
      ...scores,
      reasons: ["The opportunity is explicitly marked DO_NOT_CONTACT."],
      missingRequirements: [],
    };
  }

  if (policy.requireContactable && opportunity.contactability !== "CONTACTABLE") {
    missingRequirements.push("Opportunity is not contactable.");
  }

  if (policy.requireIdentity && !opportunity.name && !opportunity.email && !opportunity.phone) {
    missingRequirements.push("No usable identity/contact field is available.");
  }

  for (const signal of policy.requiredSignals ?? []) {
    if (!hasSignal(opportunity, signal)) {
      missingRequirements.push(`Required signal ${signal} is missing.`);
    }
  }

  if (opportunity.status === "INVALID" || opportunity.status === "DUPLICATE") {
    return {
      opportunityId: opportunity.id,
      decision: "INVALID",
      ...scores,
      reasons: ["Opportunity is already marked invalid or duplicate."],
      missingRequirements,
    };
  }

  if (missingRequirements.length === 0 && scores.qualificationScore >= profile.hotScore) {
    reasons.push(`Qualification score ${scores.qualificationScore} reached the HOT threshold.`);
    return { opportunityId: opportunity.id, decision: "HOT", ...scores, reasons, missingRequirements };
  }

  if (missingRequirements.length === 0 && scores.qualificationScore >= profile.minQualificationScore) {
    reasons.push(`Qualification score ${scores.qualificationScore} meets the ${profile.minQualificationScore} threshold.`);
    return { opportunityId: opportunity.id, decision: "QUALIFIED", ...scores, reasons, missingRequirements };
  }

  const decision = scores.fitScore >= profile.minFitScore || scores.intentScore >= profile.minIntentScore
    ? "QUALIFYING"
    : "REVIEW";

  return { opportunityId: opportunity.id, decision, ...scores, reasons, missingRequirements };
}

export function convertQualifiedOpportunityToLead(
  opportunity: Opportunity,
  businessId: string,
  leadId: string,
  result: QualificationResult,
) {
  if (!["QUALIFIED", "HOT"].includes(result.decision)) return null;
  return convertOpportunityToLead(opportunity.id, businessId, leadId);
}

export function defaultQualificationProfile(): IdealCustomerProfile {
  return {
    serviceKeywords: [],
    locations: [],
    customerTypes: [],
    minFitScore: 60,
    minIntentScore: 60,
    minQualificationScore: 65,
    hotScore: 85,
  };
}
