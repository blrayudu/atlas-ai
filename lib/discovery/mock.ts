import type { DiscoverySourceAdapter } from "./adapter";
import type { DiscoveryCandidate } from "./types";

const SYNTHETIC_SOURCE = {
  id: "mock-discovery",
  type: "PUBLIC_WEB" as const,
  name: "Atlas Synthetic Discovery",
};

function candidate(
  id: string,
  name: string,
  serviceIntent: string,
  location: string,
  buyingIntent: number,
): DiscoveryCandidate {
  const capturedAt = new Date("2026-01-01T00:00:00.000Z").toISOString();

  return {
    source: SYNTHETIC_SOURCE,
    sourceReference: `mock:${id}`,
    name,
    location,
    serviceIntent,
    summary: `Synthetic opportunity matching ${serviceIntent} in ${location}.`,
    contactability: "UNKNOWN",
    signals: [
      {
        type: "SERVICE_RELEVANCE",
        score: 92,
        reason: `Strong match for ${serviceIntent}.`,
      },
      {
        type: "GEOGRAPHIC_FIT",
        score: 88,
        reason: `Location matches the configured target area: ${location}.`,
      },
      {
        type: "CUSTOMER_FIT",
        score: 78,
        reason: "Synthetic profile matches the configured customer segment.",
      },
      {
        type: "BUYING_INTENT",
        score: buyingIntent,
        reason: "Synthetic discovery signal indicates recent purchase intent.",
      },
      {
        type: "RECENCY",
        score: 90,
        reason: "Synthetic signal is marked as recently observed.",
      },
      {
        type: "SOURCE_CONFIDENCE",
        score: 75,
        reason: "Synthetic source has a deterministic development confidence.",
      },
      {
        type: "IDENTITY_CONFIDENCE",
        score: 65,
        reason: "Identity is intentionally incomplete in the mock source.",
      },
      {
        type: "CONTACTABILITY",
        score: 50,
        reason: "No contact channel is assumed by the mock source.",
      },
    ],
    evidence: [
      {
        id: `mock-evidence:${id}`,
        kind: "SOURCE_CONTENT",
        summary: "Synthetic discovery evidence generated locally for development.",
        capturedAt,
      },
    ],
  };
}

export const mockDiscoverySource: DiscoverySourceAdapter = {
  id: "mock-discovery",
  name: "Atlas Synthetic Discovery",
  capabilities: {
    canSearch: true,
    canFetchDetails: false,
    canReceiveInbound: false,
    identityFields: ["name", "location", "serviceIntent"],
    freshnessMinutes: 60,
    maxRequestsPerMinute: 60,
    allowedOperations: ["synthetic_search"],
  },

  async health() {
    return {
      status: "HEALTHY",
      checkedAt: new Date().toISOString(),
      message: "Deterministic local source is available.",
    };
  },

  async discover(request) {
    const query = request.query?.trim().toLowerCase() || "customer demand";
    const candidates = [
      candidate("001", "Priya Sharma", query, "Bengaluru", 94),
      candidate("002", "Rahul Mehta", query, "Bengaluru", 82),
      candidate("003", "Ananya Rao", query, "Bengaluru", 71),
    ];

    return candidates.slice(0, Math.max(1, Math.min(request.limit ?? 3, candidates.length)));
  },
};
