import type { SupabaseClient } from "@supabase/supabase-js";

import type { TenantRecord, TenantRepository } from "./types";

type SupabaseRow = TenantRecord & Record<string, unknown>;

export function createSupabaseTenantRepository<T extends TenantRecord>(
  client: SupabaseClient,
  table: string,
  businessId: string,
): TenantRepository<T> {
  if (!businessId) {
    throw new Error("A businessId is required for tenant-scoped persistence.");
  }

  return {
    async list() {
      const { data, error } = await client.from(table).select("*").eq("business_id", businessId);
      if (error) throw error;
      return (data ?? []) as T[];
    },

    async get(id) {
      const { data, error } = await client
        .from(table)
        .select("*")
        .eq("business_id", businessId)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as T | null) ?? null;
    },

    async upsert(record) {
      if (record.business_id !== businessId) {
        throw new Error("Tenant mismatch: record business_id does not match repository scope.");
      }

      const { data, error } = await client
        .from(table)
        .upsert(record as SupabaseRow)
        .select("*")
        .single();
      if (error) throw error;
      return data as T;
    },

    async remove(id) {
      const { error } = await client
        .from(table)
        .delete()
        .eq("business_id", businessId)
        .eq("id", id);
      if (error) throw error;
    },
  };
}
