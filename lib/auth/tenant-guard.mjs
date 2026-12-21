/**
 * Pure tenant-resolution guards, extracted from lib/auth/tenant.ts so the
 * ownership rules are unit-testable without Supabase credentials.
 *
 * These are defence-in-depth only: the database query is already scoped by
 * owner_id and Row Level Security (is_business_owner) is the real boundary.
 * A row that does not belong to the signed-in user must never be treated as
 * the current tenant, even if a query or cache returns it.
 */

export function isBusinessOwnedBy(business, userId) {
  return Boolean(
    business &&
      typeof business === "object" &&
      typeof userId === "string" &&
      userId.length > 0 &&
      business.owner_id === userId,
  );
}

/**
 * Resolve the current tenant from candidate business rows for a user.
 * Returns the earliest-created business the user actually owns, or null.
 * Rows owned by anyone else are ignored, never returned.
 */
export function resolveTenantBusiness(candidates, userId) {
  if (!Array.isArray(candidates) || !userId) return null;
  const owned = candidates.filter((business) => isBusinessOwnedBy(business, userId));
  if (owned.length === 0) return null;
  return [...owned].sort((a, b) =>
    String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
  )[0];
}
