import type { DiscoveryCandidate, DiscoveryRequest, DiscoverySourceCapabilities, DiscoverySourceHealth } from "./types";
import type { DiscoverySourceAdapter } from "./adapter";

export type JsonDiscoveryCandidate = Partial<DiscoveryCandidate> & {
  summary: string;
};

export type HttpJsonDiscoveryAdapterConfig = {
  id: string;
  name: string;
  endpoint: string;
  allowedHosts: string[];
  capabilities?: Partial<DiscoverySourceCapabilities>;
  headers?: Record<string, string>;
  mapCandidate?: (value: unknown) => JsonDiscoveryCandidate | null;
  fetcher?: typeof fetch;
};

const DEFAULT_CAPABILITIES: DiscoverySourceCapabilities = {
  canSearch: true,
  canFetchDetails: false,
  canReceiveInbound: false,
  identityFields: ["name", "email", "phone"],
  allowedOperations: ["SEARCH"],
};

function isAllowedHost(endpoint: string, allowedHosts: string[]): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }

  if (url.protocol !== "https:") return false;
  return allowedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
}

function defaultMapCandidate(value: unknown): JsonDiscoveryCandidate | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.summary !== "string" || record.summary.trim().length === 0) return null;

  return {
    summary: record.summary,
    name: typeof record.name === "string" ? record.name : undefined,
    email: typeof record.email === "string" ? record.email : undefined,
    phone: typeof record.phone === "string" ? record.phone : undefined,
    location: typeof record.location === "string" ? record.location : undefined,
    serviceIntent: typeof record.serviceIntent === "string" ? record.serviceIntent : undefined,
    sourceUrl: typeof record.sourceUrl === "string" ? record.sourceUrl : undefined,
    sourceReference: typeof record.sourceReference === "string" ? record.sourceReference : undefined,
    contactability: "UNKNOWN",
    signals: Array.isArray(record.signals) ? (record.signals as JsonDiscoveryCandidate["signals"]) : [],
    evidence: Array.isArray(record.evidence) ? (record.evidence as JsonDiscoveryCandidate["evidence"]) : [],
  };
}

function toCandidates(payload: unknown, mapCandidate: (value: unknown) => JsonDiscoveryCandidate | null): DiscoveryCandidate[] {
  const values = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as Record<string, unknown>).items)
      ? ((payload as Record<string, unknown>).items as unknown[])
      : [payload];

  return values
    .map(mapCandidate)
    .filter((candidate): candidate is JsonDiscoveryCandidate => Boolean(candidate))
    .map((candidate) => ({
      ...candidate,
      source:
        candidate.source ?? {
          id: "http-json",
          type: "OFFICIAL_API",
          name: "Configured HTTP JSON source",
        },
      contactability: candidate.contactability ?? "UNKNOWN",
      signals: candidate.signals ?? [],
      evidence: candidate.evidence ?? [],
    }));
}

export function createHttpJsonDiscoveryAdapter(config: HttpJsonDiscoveryAdapterConfig): DiscoverySourceAdapter {
  const fetcher = config.fetcher ?? fetch;
  const capabilities = { ...DEFAULT_CAPABILITIES, ...config.capabilities };

  return {
    id: config.id,
    name: config.name,
    capabilities,

    async health(): Promise<DiscoverySourceHealth> {
      const checkedAt = new Date().toISOString();
      if (!isAllowedHost(config.endpoint, config.allowedHosts)) {
        return { status: "UNAVAILABLE", checkedAt, message: "Endpoint must be HTTPS and match an explicitly allowed host." };
      }

      try {
        const response = await fetcher(config.endpoint, {
          method: "GET",
          headers: config.headers,
        });
        return response.ok
          ? { status: "HEALTHY", checkedAt }
          : { status: "DEGRADED", checkedAt, message: `Source returned HTTP ${response.status}.` };
      } catch (error) {
        return {
          status: "UNAVAILABLE",
          checkedAt,
          message: error instanceof Error ? error.message : "Source health check failed.",
        };
      }
    },

    async discover(request: DiscoveryRequest): Promise<DiscoveryCandidate[]> {
      if (!isAllowedHost(config.endpoint, config.allowedHosts)) {
        throw new Error("Discovery endpoint is not allowed. Configure an HTTPS endpoint and explicit allowed host.");
      }

      const url = new URL(config.endpoint);
      if (request.query) url.searchParams.set("query", request.query);
      if (request.limit) url.searchParams.set("limit", String(request.limit));

      const response = await fetcher(url.toString(), {
        method: "GET",
        headers: config.headers,
      });
      if (!response.ok) throw new Error(`Discovery source returned HTTP ${response.status}.`);

      const payload: unknown = await response.json();
      return toCandidates(payload, config.mapCandidate ?? defaultMapCandidate).slice(0, request.limit ?? 50);
    },
  };
}
