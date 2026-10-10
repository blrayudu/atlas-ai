import type { DiscoverySourceAdapter } from "./adapter";

export type DiscoveryAcquisitionPolicy = {
  enabledSourceIds: string[];
  maxSourcesPerRun: number;
  maxCandidatesPerSource: number;
  requireContactability?: boolean;
  allowedOperations?: string[];
};

export type DiscoveryPolicyDecision = {
  allowed: boolean;
  reason?: string;
};

export function evaluateDiscoverySource(
  policy: DiscoveryAcquisitionPolicy,
  adapter: DiscoverySourceAdapter,
): DiscoveryPolicyDecision {
  if (!policy.enabledSourceIds.includes(adapter.id)) {
    return { allowed: false, reason: "Source is not enabled for this business." };
  }

  const allowedOperations = policy.allowedOperations ?? ["search"];
  const missingOperation = allowedOperations.some(
    (operation) => !adapter.capabilities.allowedOperations.includes(operation),
  );

  if (missingOperation) {
    return { allowed: false, reason: "Source does not support the required operation policy." };
  }

  return { allowed: true };
}

export function normalizeDiscoveryPolicy(policy: DiscoveryAcquisitionPolicy): DiscoveryAcquisitionPolicy {
  return {
    ...policy,
    maxSourcesPerRun: Math.max(1, Math.min(Math.floor(policy.maxSourcesPerRun || 1), 10)),
    maxCandidatesPerSource: Math.max(1, Math.min(Math.floor(policy.maxCandidatesPerSource || 10), 25)),
    enabledSourceIds: [...new Set(policy.enabledSourceIds)],
    allowedOperations: [...new Set(policy.allowedOperations ?? ["search"])],
  };
}
