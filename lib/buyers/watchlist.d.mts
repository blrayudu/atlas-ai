export function extractYouTubeChannelId(input: unknown): string | null;
export function validateWatchlistEntry(input?: Record<string, unknown>): { ok: boolean; error?: string; entry?: Record<string, unknown> };
export function parseYouTubeRss(xml: unknown): { channelTitle: string; videos: Array<Record<string, unknown>> };
export function scoreBuyerSignals(videos?: Array<Record<string, unknown>>, now?: Date): Record<string, unknown>;
export function buildBuyerLead(entry: Record<string, unknown>, signal: Record<string, unknown>, businessId: string): Record<string, unknown>;
export function generateBuyerOutreach(input?: Record<string, unknown>): Record<string, unknown>;
