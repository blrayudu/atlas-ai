import type { CustomerProfile } from "./customer-profile.mjs";

export function parseProfileRequestBody(
  body: unknown,
  businessId: string,
): { profile: CustomerProfile | null; errors: string[] };
export function buildOnboardingProfile(business: {
  id?: string;
  industry?: string | null;
} | null | undefined): CustomerProfile;
