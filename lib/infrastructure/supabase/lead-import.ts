import { createSupabaseServerClient } from "../../supabase/server";
import type { LeadStatus } from "../../leads/types";

type ImportLead = {
  name: string;
  email?: string | null;
  phone?: string | null;
  source?: string | null;
  status?: LeadStatus;
  score?: number;
  service?: string | null;
  preferredTime?: string | null;
  notes?: string;
  importKey: string;
};

const IMPORT_COLUMNS =
  "id, business_id, name, email, phone, source, status, score, service, preferred_time, notes, import_key, created_at, updated_at";

export type LeadImportSummary = {
  processed: number;
  created: number;
  updated: number;
  rejected: number;
};

export async function importProductionLeads(
  businessId: string,
  rows: ImportLead[],
): Promise<LeadImportSummary> {
  const supabase = await createSupabaseServerClient();
  let created = 0;
  let updated = 0;
  let rejected = 0;

  for (const row of rows) {
    const email = row.email?.trim().toLowerCase() || null;
    const phone = row.phone?.trim() || null;

    if (!row.name.trim() || (!email && !phone)) {
      rejected += 1;
      continue;
    }

    const base = {
      business_id: businessId,
      name: row.name.trim(),
      email,
      phone,
      source: row.source?.trim() || "Customer import",
      status: row.status ?? "NEW",
      score: row.score ?? 0,
      service: row.service?.trim() || null,
      preferred_time: row.preferredTime?.trim() || null,
      notes: row.notes?.trim() || "Imported from customer data.",
      import_key: row.importKey,
    };

    let existingId: string | null = null;
    if (email) {
      const { data } = await supabase
        .from("leads")
        .select("id")
        .eq("business_id", businessId)
        .ilike("email", email)
        .maybeSingle();
      existingId = data?.id ?? null;
    }

    if (!existingId && phone) {
      const { data } = await supabase
        .from("leads")
        .select("id")
        .eq("business_id", businessId)
        .eq("phone", phone)
        .maybeSingle();
      existingId = data?.id ?? null;
    }

    const query = existingId
      ? supabase.from("leads").update(base).eq("id", existingId).eq("business_id", businessId)
      : supabase.from("leads").upsert(base, { onConflict: "business_id,import_key" });

    const { data, error } = await query.select(IMPORT_COLUMNS).maybeSingle();
    if (error || !data) {
      rejected += 1;
      continue;
    }

    if (existingId) updated += 1;
    else created += 1;
  }

  return { processed: rows.length, created, updated, rejected };
}
