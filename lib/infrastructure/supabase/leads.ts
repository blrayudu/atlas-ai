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
};

const LEAD_COLUMNS =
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
  if (error) throw error;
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
