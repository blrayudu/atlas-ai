import type { CustomerProfile } from "./customer-profile.mjs";

export type DiscoveryKeywordOrigin = "override" | "profile" | "none";

export function deriveProfileDiscoveryKeywords(
  profile: Partial<CustomerProfile> | null | undefined,
  maxKeywords?: number,
): string[];

export function resolveDiscoveryKeywords(input?: {
  configKeywords?: unknown;
  profile?: Partial<CustomerProfile> | null;
  useProfileKeywords?: boolean;
}): { keywords: string[]; origin: DiscoveryKeywordOrigin };
