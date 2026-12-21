import {
  createEmptyCustomerProfile,
  normalizeCustomerProfile,
  validateCustomerProfile,
} from "./customer-profile.mjs";

/**
 * Pure request-body handling for PUT /api/workspace/profile, extracted so
 * validation and tenant-id handling are unit-testable without credentials.
 *
 * The business id always comes from the server-resolved tenant; any
 * businessId in the request body is ignored (never trusted).
 */
export function parseProfileRequestBody(body, businessId) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { profile: null, errors: ["Request body must be an object"] };
  }
  const input = body.profile ?? body;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { profile: null, errors: ["Profile must be an object"] };
  }
  const profile = normalizeCustomerProfile(input, businessId);
  const validation = validateCustomerProfile(profile);
  if (!validation.valid) return { profile: null, errors: validation.errors };
  return { profile, errors: [] };
}

/**
 * Initial profile created during onboarding so a new workspace ends
 * onboarding with a persisted profile row. Seeded only with facts the
 * workspace already knows (its industry, if set); nothing is invented —
 * no guessed customer type, pricing, currency or offerings.
 */
export function buildOnboardingProfile(business) {
  const profile = createEmptyCustomerProfile(business?.id ?? "");
  const industry = typeof business?.industry === "string" ? business.industry.trim() : "";
  if (industry) profile.industries = [industry.slice(0, 120)];
  return profile;
}
