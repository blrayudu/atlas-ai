import { createSupabaseServerClient } from "../../supabase/server";
import type { Lead, LeadStatus } from "../../leads/types";

type ProductionLead = {
  id: string;
  business_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  status: LeadStatus;
  score: number;
  service: string | null;
  preferred_time: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
  opportunity_id?: string | null;
  evidence?: unknown[];
  contact_route?: string | null;
  contactability?: string;
  stage_changed_at?: string | null;
  follow_up_at?: string | null;
};

const LEAD_COLUMNS =
  "id, business_id, name, email, phone, source, status, score, service, preferred_time, notes, created_at, updated_at, opportunity_id, evidence, contact_route, contactability, stage_changed_at, follow_up_at";
const LEGACY_LEAD_COLUMNS =
  "id, business_id, name, email, phone, source, status, score, service, preferred_time, notes, created_at, updated_at";

function toLead(row: ProductionLead): Lead {
  return {
    id: row.id,
    name: row.name,
    contact: row.email || row.phone || "No contact provided",
    service: row.service || "Not specified",
    preferredTime: row.preferred_time || "Not specified",
    notes: row.notes,
    status: row.status,
    score: row.score,
    createdAt: row.created_at,
    opportunityId: row.opportunity_id ?? null,
    contactRoute: row.contact_route ?? row.email ?? row.phone ?? null,
    contactability: row.contactability ?? "UNKNOWN",
    evidence: Array.isArray(row.evidence) ? row.evidence : [],
    stageChangedAt: row.stage_changed_at ?? null,
    followUpAt: row.follow_up_at ?? null,
    updatedAt: row.updated_at,
  };
}

export async function getProductionLeads(
  businessId: string,
  filters: { status?: LeadStatus | "ALL"; search?: string } = {},
): Promise<Lead[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("leads")
    .select(LEAD_COLUMNS)
    .eq("business_id", businessId)
    .order("updated_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") query = query.eq("status", filters.status);

  const search = filters.search?.trim();
  if (search) {
    const escaped = search.replace(/,/g, "").replace(/%/g, "").replace(/_/g, "");
    if (escaped) {
      query = query.or(
        `name.ilike.%${escaped}%,email.ilike.%${escaped}%,phone.ilike.%${escaped}%,service.ilike.%${escaped}%,notes.ilike.%${escaped}%`,
      );
    }
  }

  const { data, error } = await query;
  if (error) {
    // PR3 columns may not be migrated yet: fall back to legacy columns
    // rather than breaking the pipeline (honest degraded mode).
    let legacy = supabase.from("leads").select(LEGACY_LEAD_COLUMNS)
      .eq("business_id", businessId).order("updated_at", { ascending: false });
    if (filters.status && filters.status !== "ALL") legacy = legacy.eq("status", filters.status);
    const retry = await legacy;
    if (retry.error) throw error;
    return (retry.data as ProductionLead[]).map(toLead);
  }
  return (data as ProductionLead[]).map(toLead);
}

export async function convertOpportunityToLead(opportunityId: string, businessId: string): Promise<Lead> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("convert_opportunity_to_lead", {
    target_opportunity_id: opportunityId,
  });

  if (error) throw error;

  const lead = data as ProductionLead | null;
  if (!lead || lead.business_id !== businessId) throw new Error("Unable to convert opportunity to lead.");
  return toLead(lead);
}
