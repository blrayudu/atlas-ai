export type TedProcurementFilters = { keywords?: string[]; cpvPrefixes?: string[] };
export type TedOpportunity = {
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
export function buildTedSearchRequest(now?: Date, lookbackDays?: number, page?: number): {
  query: string; fields: string[]; page: number; limit: number; scope: "ACTIVE";
  checkQuerySyntax: boolean; paginationMode: "PAGE_NUMBER";
};
export function isSafeTedApiUrl(value: string): boolean;
export function parseTedNotices(payload: unknown, options?: { capturedAt?: string; filters?: TedProcurementFilters }): TedOpportunity[];
export function discoverTedNotices(options?: {
  now?: Date; lookbackDays?: number; capturedAt?: string; filters?: TedProcurementFilters;
  fetchImpl?: typeof fetch; sleep?: (ms: number) => Promise<void>;
}): Promise<TedOpportunity[]>;
export const TED_SEARCH_API: string;
