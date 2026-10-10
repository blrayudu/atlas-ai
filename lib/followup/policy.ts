import type {
  FollowUpEligibility,
  FollowUpPolicy,
  FollowUpTarget,
} from "./types";

export function checkFollowUpEligibility(
  target: FollowUpTarget,
  policy: FollowUpPolicy,
  now = new Date(),
): FollowUpEligibility {
  const reasons: string[] = [];

  if (!policy.enabled) reasons.push("Policy is disabled.");
  if (target.businessId !== policy.businessId) reasons.push("Tenant mismatch.");
  if (!policy.allowedStatuses.includes(target.status)) {
    reasons.push(`Status ${target.status} is not eligible.`);
  }
  if (policy.requireContactable && target.contactability !== "CONTACTABLE") {
    reasons.push("Target is not contactable.");
  }
  if (policy.requireLead && !target.leadId) reasons.push("Target has not crossed the lead boundary.");
  if (!policy.allowedChannels.length) reasons.push("No channels are enabled.");
  if (policy.maxStepsPerTarget <= 0) reasons.push("Maximum step count is zero.");

  if (target.lastActionAt) {
    const elapsedMinutes = (now.getTime() - new Date(target.lastActionAt).getTime()) / 60000;
    if (elapsedMinutes < policy.cooldownMinutes) {
      reasons.push(`Cooldown active for ${Math.ceil(policy.cooldownMinutes - elapsedMinutes)} more minutes.`);
    }
  }

  return { eligible: reasons.length === 0, reasons };
}

export function filterAllowedSteps(policy: FollowUpPolicy) {
  return policy.steps
    .filter((step) => policy.allowedChannels.includes(step.channel))
    .slice(0, Math.max(0, policy.maxStepsPerTarget));
}
