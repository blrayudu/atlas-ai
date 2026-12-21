export const LEAD_STAGES: readonly string[];
export function canTransitionLeadStage(from: string, to: string, options?: { reopen?: boolean }): boolean;
export function leadDedupeKey(businessId: string, opportunityId: string): string | null;
export function buildLeadFromOpportunity(opportunity: Record<string, unknown> & { id: string }, businessId: string): Record<string, unknown>;
export function isDuplicateConversion(existingLead: Record<string, unknown> | null, businessId: string, opportunityId: string): boolean;
