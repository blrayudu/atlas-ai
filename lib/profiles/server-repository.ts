import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CustomerProfile } from "./customer-profile.mjs";
import {
  customerProfileFromRow,
  customerProfileToRow,
} from "./profile-record.mjs";
import type { CustomerProfileRow } from "./profile-record.mjs";

/**
 * Server-side customer profile persistence.
 *
 * Uses the cookie-scoped Supabase server client, so Row Level Security
 * (customer_profiles_owner via is_business_owner) applies to every query.
 * Callers must resolve the business server-side (lib/auth/tenant) and pass
 * that business id — never a client-supplied id.
 */

export class ProfileStorageUnavailableError extends Error {
  constructor(message = "Profile storage is unavailable.") {
    super(message);
    this.name = "ProfileStorageUnavailableError";
  }
}

const COLUMNS =
  "business_id, version, customer_type, summary, offerings, industries, " +
  "service_areas, customer_segments, portfolio_urls, goals, pricing_min, " +
  "pricing_max, pricing_currency, capacity, availability, ideal_customer, " +
  "created_at, updated_at";

export async function getCustomerProfileForBusiness(
  businessId: string,
): Promise<CustomerProfile | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("customer_profiles")
    .select(COLUMNS)
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) throw new ProfileStorageUnavailableError();
  if (!data) return null;
  return customerProfileFromRow(data as Partial<CustomerProfileRow>, businessId);
}

export async function upsertCustomerProfileForBusiness(
  businessId: string,
  profile: CustomerProfile,
): Promise<CustomerProfile> {
  const supabase = await createSupabaseServerClient();
  // business_id always comes from the server-resolved tenant, overriding
  // anything the client sent in the profile body.
  const row = customerProfileToRow({ ...profile, businessId });
  const { data, error } = await supabase
    .from("customer_profiles")
    .upsert(row, { onConflict: "business_id" })
    .select(COLUMNS)
    .single();

  if (error || !data) throw new ProfileStorageUnavailableError();
  return customerProfileFromRow(data as Partial<CustomerProfileRow>, businessId);
}
