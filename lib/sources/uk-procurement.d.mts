export function buildFindTenderQuery(now?: Date, lookbackDays?: number): URL;
export function isSafeFindTenderNextUrl(value: string): boolean;
export function parseFindTenderReleases(payload: unknown, options?: {
  capturedAt?: string;
  filters?: { keywords?: string[]; cpvPrefixes?: string[] };
}): Array<{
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
}>;
export const FIND_TENDER_API: string;
