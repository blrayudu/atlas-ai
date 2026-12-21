export type RemoteJobOpportunity = {
  sourceReference: string;
  name: string;
  location: string;
  serviceIntent: string;
  summary: string;
  score: number;
  scoreExplanation: string;
  contactability: "UNKNOWN";
  publishedAt?: string;
  signals: [];
  evidence: Array<{ id: string; kind: "API_RESULT"; summary: string; sourceUrl: string; capturedAt: string }>;
};

export type SharedFetchCache = {
  get(key: string): Promise<{ fetchedAt: number; payload: unknown } | null>;
  set(key: string, entry: { fetchedAt: number; payload: unknown }): Promise<void>;
};

export type RemoteJobsOptions = {
  capturedAt?: string;
  filters?: { keywords?: string[] };
  now?: Date;
  fetchImpl?: typeof fetch;
  sharedCache?: SharedFetchCache | null;
};

export function parseRemotiveJobs(payload: unknown, options?: RemoteJobsOptions): RemoteJobOpportunity[];
export function parseRemoteOkJobs(payload: unknown, options?: RemoteJobsOptions): RemoteJobOpportunity[];
export function discoverRemotiveJobs(options?: RemoteJobsOptions): Promise<RemoteJobOpportunity[]>;
export function discoverRemoteOkJobs(options?: RemoteJobsOptions): Promise<RemoteJobOpportunity[]>;
export function clearRemoteJobsCache(): void;
export const REMOTIVE_API: string;
export const REMOTE_OK_API: string;
