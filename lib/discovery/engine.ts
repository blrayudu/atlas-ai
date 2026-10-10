import { ingestOpportunity } from "@/lib/opportunities/domain";
import type { Opportunity } from "@/lib/opportunities/types";
import { saveDiscoveryRun, updateDiscoveryRunStatus } from "./runs";
import type { DiscoverySourceAdapter } from "./adapter";
import type { DiscoveryRequest, DiscoveryRun } from "./types";

export const MAX_DISCOVERY_CANDIDATES = 25;

function createRun(request: DiscoveryRequest, adapter: DiscoverySourceAdapter): DiscoveryRun {
  return {
    id: crypto.randomUUID(),
    businessId: request.businessId,
    sourceId: adapter.id,
    sourceName: adapter.name,
    status: "RUNNING",
    query: request.query?.trim() || undefined,
    startedAt: new Date().toISOString(),
    stats: {
      candidates: 0,
      created: 0,
      duplicates: 0,
      invalid: 0,
      errors: 0,
    },
  };
}

function normalizeLimit(limit?: number) {
  if (!Number.isFinite(limit)) return 10;
  return Math.max(1, Math.min(Math.floor(limit as number), MAX_DISCOVERY_CANDIDATES));
}

export async function runDiscovery(
  request: DiscoveryRequest,
  adapter: DiscoverySourceAdapter,
) {
  const boundedRequest = {
    ...request,
    limit: normalizeLimit(request.limit),
  };
  const run = createRun(boundedRequest, adapter);
  saveDiscoveryRun(run);

  const health = await adapter.health();
  if (health.status === "UNAVAILABLE") {
    const failed = updateDiscoveryRunStatus(run.id, run.businessId, "FAILED", {
      completedAt: new Date().toISOString(),
      error: health.message ?? "Discovery source is unavailable.",
    });
    return { run: failed ?? { ...run, status: "FAILED" as const }, opportunities: [] as Opportunity[] };
  }

  try {
    const candidates = await adapter.discover(boundedRequest);
    const opportunities: Opportunity[] = [];
    const stats = { ...run.stats, candidates: candidates.length };

    for (const candidate of candidates) {
      if (!candidate.summary.trim()) {
        stats.invalid += 1;
        continue;
      }

      try {
        const opportunity = ingestOpportunity({
          businessId: boundedRequest.businessId,
          source: candidate.source,
          sourceReference: candidate.sourceReference,
          sourceUrl: candidate.sourceUrl,
          discoveredAt: new Date().toISOString(),
          name: candidate.name,
          email: candidate.email,
          phone: candidate.phone,
          location: candidate.location,
          serviceIntent: candidate.serviceIntent,
          summary: candidate.summary,
          signals: candidate.signals,
          evidence: candidate.evidence,
          contactability: candidate.contactability,
          duplicateKey: candidate.duplicateKey,
        });

        opportunities.push(opportunity);
        if (opportunity.status === "DUPLICATE") stats.duplicates += 1;
        else stats.created += 1;
      } catch {
        stats.errors += 1;
      }
    }

    const status = stats.errors > 0 || stats.invalid > 0 ? "PARTIAL" : "COMPLETED";
    const completed = updateDiscoveryRunStatus(run.id, run.businessId, status, {
      completedAt: new Date().toISOString(),
      stats,
    });

    return {
      run: completed ?? { ...run, status, completedAt: new Date().toISOString(), stats },
      opportunities,
    };
  } catch (error) {
    const failed = updateDiscoveryRunStatus(run.id, run.businessId, "FAILED", {
      completedAt: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Discovery source failed.",
    });

    return {
      run: failed ?? {
        ...run,
        status: "FAILED" as const,
        completedAt: new Date().toISOString(),
      },
      opportunities: [] as Opportunity[],
    };
  }
}
