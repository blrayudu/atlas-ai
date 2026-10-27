export const SOURCE_KINDS = ["MOCK", "CSV", "API", "PARTNER", "PUBLIC_WEB"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const SOURCE_STATUSES = ["READY", "PAUSED", "ERROR"] as const;
export type SourceStatus = (typeof SOURCE_STATUSES)[number];

export const RUN_STATUSES = ["REQUESTED", "RUNNING", "SUCCEEDED", "FAILED", "CANCELLED", "DEFERRED"] as const;
export type DiscoveryRunStatus = (typeof RUN_STATUSES)[number];

export type DiscoverySource = {
  id: string;
  businessId: string;
  sourceKey: string;
  name: string;
  kind: SourceKind;
  description: string;
  enabled: boolean;
  status: SourceStatus;
  config: Record<string, unknown>;
  minIntervalSeconds: number;
  dailyRunLimit: number;
  minOpportunityScore: number;
  requireIdentity: boolean;
  requireEvidence: boolean;
  consecutiveFailures: number;
  lastError?: string;
  lastSuccessAt?: string;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type DiscoveryRun = {
  id: string;
  businessId: string;
  sourceId: string;
  status: DiscoveryRunStatus;
  requestedAt: string;
  startedAt?: string;
  completedAt?: string;
  discoveredCount: number;
  createdCount: number;
  rejectedCount: number;
  error?: string;
};
