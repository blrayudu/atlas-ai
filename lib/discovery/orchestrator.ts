import type { Opportunity } from "@/lib/opportunities/types";
import { runDiscovery } from "./engine";
import type { DiscoverySourceAdapter } from "./adapter";
import { evaluateDiscoverySource, normalizeDiscoveryPolicy, type DiscoveryAcquisitionPolicy } from "./policy";
import { recordDiscoveryAudit } from "./orchestrator-audit";

export type DiscoveryOrchestrationRequest = {
  businessId: string;
  query?: string;
  policy: DiscoveryAcquisitionPolicy;
};

export type DiscoveryOrchestrationResult = {
  businessId: string;
  opportunities: Opportunity[];
  runs: Array<Awaited<ReturnType<typeof runDiscovery>>["run"]>;
  skippedSources: Array<{ sourceId: string; reason: string }>;
};

export async function orchestrateDiscovery(
  request: DiscoveryOrchestrationRequest,
  adapters: DiscoverySourceAdapter[],
): Promise<DiscoveryOrchestrationResult> {
  const policy = normalizeDiscoveryPolicy(request.policy);
  const selected = adapters.filter((adapter) => policy.enabledSourceIds.includes(adapter.id));
  const boundedAdapters = selected.slice(0, policy.maxSourcesPerRun);
  const skippedSources: DiscoveryOrchestrationResult["skippedSources"] = [];
  const opportunities: Opportunity[] = [];
  const runs: DiscoveryOrchestrationResult["runs"] = [];
  const seenKeys = new Set<string>();

  for (const adapter of selected.slice(policy.maxSourcesPerRun)) {
    skippedSources.push({ sourceId: adapter.id, reason: "Source limit reached for this run." });
  }

  for (const adapter of boundedAdapters) {
    const decision = evaluateDiscoverySource(policy, adapter);
    if (!decision.allowed) {
      skippedSources.push({ sourceId: adapter.id, reason: decision.reason ?? "Source blocked by policy." });
      recordDiscoveryAudit({
        businessId: request.businessId,
        sourceId: adapter.id,
        action: "SOURCE_SKIPPED",
        detail: decision.reason ?? "Source blocked by policy.",
      });
      continue;
    }

    const result = await runDiscovery(
      {
        businessId: request.businessId,
        query: request.query,
        limit: policy.maxCandidatesPerSource,
      },
      adapter,
    );

    runs.push(result.run);

    for (const opportunity of result.opportunities) {
      const key = opportunity.duplicateKey ?? opportunity.id;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      opportunities.push(opportunity);
    }

    recordDiscoveryAudit({
      businessId: request.businessId,
      sourceId: adapter.id,
      action: "SOURCE_RUN_COMPLETED",
      detail: `${result.opportunities.length} opportunities returned.`,
    });
  }

  recordDiscoveryAudit({
    businessId: request.businessId,
    action: "ORCHESTRATION_COMPLETED",
    detail: `${opportunities.length} unique opportunities retained across ${runs.length} source runs.`,
  });

  return { businessId: request.businessId, opportunities, runs, skippedSources };
}
