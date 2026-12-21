export function isBusinessOwnedBy(
  business: { owner_id?: unknown } | null | undefined,
  userId: string | null | undefined,
): boolean;
export function resolveTenantBusiness<T extends { owner_id?: unknown; created_at?: unknown }>(
  candidates: T[] | null | undefined,
  userId: string | null | undefined,
): T | null;
