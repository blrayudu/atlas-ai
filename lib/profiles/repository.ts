import {
  createEmptyCustomerProfile,
  normalizeCustomerProfile,
  validateCustomerProfile,
} from "./customer-profile.mjs";
import type { CustomerProfile } from "./customer-profile.mjs";

const STORAGE_PREFIX = "atlas-customer-profile:v1:";

function storageAvailable() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getCustomerProfile(businessId: string): CustomerProfile {
  if (!businessId || !storageAvailable()) return createEmptyCustomerProfile(businessId);

  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${businessId}`);
    return raw
      ? normalizeCustomerProfile(JSON.parse(raw), businessId)
      : createEmptyCustomerProfile(businessId);
  } catch {
    return createEmptyCustomerProfile(businessId);
  }
}

export function saveCustomerProfile(
  businessId: string,
  input: Partial<CustomerProfile>,
): { profile: CustomerProfile | null; errors: string[] } {
  if (!businessId) return { profile: null, errors: ["A workspace is required."] };
  if (!storageAvailable()) return { profile: null, errors: ["Browser storage is unavailable."] };

  const profile = normalizeCustomerProfile(
    { ...input, updatedAt: new Date().toISOString() },
    businessId,
  );
  const validation = validateCustomerProfile(profile);
  if (!validation.valid) return { profile: null, errors: validation.errors };

  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${businessId}`, JSON.stringify(profile));
    return { profile, errors: [] };
  } catch {
    return { profile: null, errors: ["Unable to save this profile in browser storage."] };
  }
}
