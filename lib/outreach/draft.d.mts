export const OUTREACH_TONES: readonly string[];
export const OUTREACH_CHANNELS: readonly string[];
export function generateOutreachDraft(input?: Record<string, unknown>): { tone: string; subject: string; body: string; factsUsed: Record<string, unknown>; status: string; requiresApproval: boolean; autoSend: boolean };
export function validateDraftEdit(body: unknown): { ok: boolean; body?: string; error?: string };
