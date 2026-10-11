import type { EngagementPolicy } from "./types";

export function normalizeEngagementPolicy(policy: EngagementPolicy): EngagementPolicy {
  return {
    ...policy,
    allowedDecisions: Array.from(new Set(policy.allowedDecisions)),
    maxActionsPerRun: Math.max(1, Math.min(100, Math.floor(policy.maxActionsPerRun || 1))),
  };
}
