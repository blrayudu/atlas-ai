import type { OpportunityEvidence, OpportunitySignal, OpportunitySource } from "@/lib/opportunities/types";

export const DISCOVERY_RUN_STATUSES = [
  "QUEUED",
  "RUNNING",
  "COMPLETED",
  "PARTIAL",
  "FAILED",
  "CANCELLED",
] as const;

export type DiscoveryRunStatus = (typeof DISCOVERY_RUN_STATUSES)[number];

export const SOURCE_HEALTH_STATUSES = [
  "HEALTHY",
  "DEGRADED",
  "UNAVAILABLE",
  "UNKNOWN",
] as const;

export type SourceHealthStatus = (typeof SOURCE_HEALTH_STATUSES)[number];

export type DiscoverySourceCapabilities = {
  canSearch: boolean;
  canFetchDetails: boolean;
  canReceiveInbound: boolean;
  identityFields: string[];
  freshnessMinutes?: number;
  maxRequestsPerMinute?: number;
  allowedOperations: string[];
};

export type DiscoverySourceHealth = {
  status: SourceHealthStatus;
  checkedAt: string;
  message?: string;
};

export type DiscoveryRequest = {
  businessId: string;
  query?: string;
  limit?: number;
};

export type DiscoveryCandidate = {
  source: OpportunitySource;
  sourceReference?: string;
  sourceUrl?: string;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  serviceIntent?: string;
  summary: string;
  signals: OpportunitySignal[];
  evidence: OpportunityEvidence[];
  contactability: "UNKNOWN" | "CONTACTABLE" | "NOT_CONTACTABLE" | "DO_NOT_CONTACT";
  duplicateKey?: string;
};

export type DiscoveryRunStats = {
  candidates: number;
  created: number;
  duplicates: number;
  invalid: number;
  errors: number;
};

export type DiscoveryRun = {
  id: string;
  businessId: string;
  sourceId: string;
  sourceName: string;
  status: DiscoveryRunStatus;
  query?: string;
  startedAt: string;
  completedAt?: string;
  stats: DiscoveryRunStats;
  error?: string;
};
