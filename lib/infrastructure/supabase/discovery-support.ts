import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { customerProfileFromRow } from "@/lib/profiles/profile-record.mjs";
import type { CustomerProfileRow } from "@/lib/profiles/profile-record.mjs";
import type { CustomerProfile } from "@/lib/profiles/customer-profile.mjs";
import type { SharedFetchCache } from "@/lib/sources/remote-jobs.mjs";

/**
 * Worker-side discovery support (service role).
 *
 * The discovery job worker has no user session, so it cannot use the
 * cookie-scoped profile repository. These helpers use the service client
 * and are always scoped by the job's business_id, which comes from the
 * claimed production job — never from client input.
 */

const PROFILE_COLUMNS =
  "business_id, version, customer_type, summary, offerings, industries, " +
  "service_areas, customer_segments, portfolio_urls, goals, pricing_min, " +
  "pricing_max, pricing_currency, capacity, availability, ideal_customer, " +
  "created_at, updated_at";

/** Load a business's customer profile for discovery keyword seeding. */
export async function getProfileForDiscovery(
  businessId: string,
): Promise<CustomerProfile | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("customer_profiles")
    .select(PROFILE_COLUMNS)
    .eq("business_id", businessId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return customerProfileFromRow(data as Partial<CustomerProfileRow>, businessId);
}

/**
 * Database-backed shared fetch cache (public.source_fetch_cache).
 * Lets every serverless instance honour provider rate guidance
 * (Remotive ~4 requests/day) instead of each instance fetching on its own.
 * If the migration has not been applied yet, get/set throw and the adapter
 * falls back to its in-memory cache.
 */
export function createSourceFetchCache(): SharedFetchCache {
  const supabase = createSupabaseServiceClient();
  return {
    async get(key) {
      const { data, error } = await supabase
        .from("source_fetch_cache")
        .select("payload, fetched_at")
        .eq("provider", key)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        fetchedAt: new Date(data.fetched_at as string).getTime(),
        payload: data.payload as unknown,
      };
    },
    async set(key, entry) {
      const { error } = await supabase
        .from("source_fetch_cache")
        .upsert(
          {
            provider: key,
            payload: entry.payload as Record<string, unknown>,
            fetched_at: new Date(entry.fetchedAt).toISOString(),
          },
          { onConflict: "provider" },
        );
      if (error) throw error;
    },
  };
}
