import { createSupabaseServerClient } from "../../supabase/server";
import type {
  Opportunity,
  OpportunityFilters,
  OpportunityStatus,
} from "../../opportunities/types";

type ProductionOpportunity = {
  id: string;
  business_id: string;
  status: OpportunityStatus;
  source: Opportunity["source"];
  source_reference: string | null;
  source_url: string | null;
  discovered_at: string;
  updated_at: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  service_intent: string | null;
  summary: string;
  signals: Opportunity["signals"];
  evidence: Opportunity["evidence"];
  score: number;
  score_explanation: string;
  duplicate_key: string | null;
  lead_id: string | null;
  contactability: Opportunity["contactability"];
  created_at: string;
};

const OPPORTUNITY_COLUMNS =
  "id, business_id, status, source, source_reference, source_url, discovered_at, updated_at, name, email, phone, location, service_intent, summary, signals, evidence, score, score_explanation, duplicate_key, lead_id, contactability, created_at";

function toOpportunity(row: ProductionOpportunity): Opportunity {
  return {
    id: row.id,
    businessId: row.business_id,
    status: row.status,
    source: row.source,
    sourceReference: row.source_reference ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    discoveredAt: row.discovered_at,
    updatedAt: row.updated_at,
    name: row.name ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    location: row.location ?? undefined,
    serviceIntent: row.service_intent ?? undefined,
    summary: row.summary,
    signals: row.signals,
    evidence: row.evidence,
    score: row.score,
    scoreExplanation: row.score_explanation,
    duplicateKey: row.duplicate_key ?? undefined,
    leadId: row.lead_id ?? undefined,
    contactability: row.contactability,
  };
}

function toRow(opportunity: Opportunity) {
  return {
    id: opportunity.id,
    business_id: opportunity.businessId,
    status: opportunity.status,
    source: opportunity.source,
    source_reference: opportunity.sourceReference ?? null,
    source_url: opportunity.sourceUrl ?? null,
    discovered_at: opportunity.discoveredAt,
    updated_at: opportunity.updatedAt,
    name: opportunity.name ?? null,
    email: opportunity.email ?? null,
    phone: opportunity.phone ?? null,
    location: opportunity.location ?? null,
    service_intent: opportunity.serviceIntent ?? null,
    summary: opportunity.summary,
    signals: opportunity.signals,
    evidence: opportunity.evidence,
    score: opportunity.score,
    score_explanation: opportunity.scoreExplanation,
    duplicate_key: opportunity.duplicateKey ?? null,
    lead_id: opportunity.leadId ?? null,
    contactability: opportunity.contactability,
  };
}

export async function getProductionOpportunities(
  businessId: string,
  filters: OpportunityFilters = {},
) {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("opportunities")
    .select(OPPORTUNITY_COLUMNS)
    .eq("business_id", businessId)
    .order("updated_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") {
    query = query.eq("status", filters.status);
  }

  const search = filters.search?.trim();
  if (search) {
    const escaped = search.replace(/,/g, "").replace(/%/g, "").replace(/_/g, "");
    if (escaped) {
      query = query.or(
        `name.ilike.%${escaped}%,email.ilike.%${escaped}%,phone.ilike.%${escaped}%,location.ilike.%${escaped}%,service_intent.ilike.%${escaped}%,summary.ilike.%${escaped}%`,
      );
    }
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data as ProductionOpportunity[]).map(toOpportunity);
}

export async function getProductionOpportunity(id: string, businessId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("opportunities")
    .select(OPPORTUNITY_COLUMNS)
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) throw error;
  return data ? toOpportunity(data as ProductionOpportunity) : null;
}

export async function saveProductionOpportunity(opportunity: Opportunity) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("opportunities")
    .upsert(toRow(opportunity), { onConflict: "id" })
    .select(OPPORTUNITY_COLUMNS)
    .single();

  if (error) throw error;
  return toOpportunity(data as ProductionOpportunity);
}

export async function updateProductionOpportunityStatus(
  id: string,
  status: OpportunityStatus,
  businessId: string,
) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("opportunities")
    .update({ status })
    .eq("id", id)
    .eq("business_id", businessId)
    .select(OPPORTUNITY_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  return data ? toOpportunity(data as ProductionOpportunity) : null;
}

export async function findProductionDuplicateOpportunity(
  duplicateKey: string,
  businessId: string,
) {
  if (!duplicateKey) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("opportunities")
    .select(OPPORTUNITY_COLUMNS)
    .eq("business_id", businessId)
    .eq("duplicate_key", duplicateKey)
    .neq("status", "DUPLICATE")
    .maybeSingle();

  if (error) throw error;
  return data ? toOpportunity(data as ProductionOpportunity) : null;
}
