import { createSupabaseServerClient } from "../../supabase/server";

type ProductionCustomer = {
  id: string;
  business_id: string;
  lead_id: string | null;
  opportunity_id: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE" | "LOST";
  converted_at: string;
  external_reference: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

const CUSTOMER_COLUMNS =
  "id, business_id, lead_id, opportunity_id, name, email, phone, status, converted_at, external_reference, metadata, created_at, updated_at";

export async function listProductionCustomers(businessId: string): Promise<ProductionCustomer[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("customers")
    .select(CUSTOMER_COLUMNS)
    .eq("business_id", businessId)
    .order("converted_at", { ascending: false });

  if (error) throw error;
  return (data as ProductionCustomer[]) ?? [];
}

export async function createProductionCustomer(
  businessId: string,
  input: {
    leadId?: string;
    opportunityId?: string;
    name?: string;
    email?: string;
    phone?: string;
    status?: ProductionCustomer["status"];
    convertedAt?: string;
    externalReference?: string;
    metadata?: Record<string, unknown>;
  },
): Promise<ProductionCustomer> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({
      business_id: businessId,
      lead_id: input.leadId ?? null,
      opportunity_id: input.opportunityId ?? null,
      name: input.name ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      status: input.status ?? "ACTIVE",
      converted_at: input.convertedAt ?? new Date().toISOString(),
      external_reference: input.externalReference ?? null,
      metadata: input.metadata ?? {},
    })
    .select(CUSTOMER_COLUMNS)
    .single();

  if (error) throw error;
  return data as ProductionCustomer;
}
