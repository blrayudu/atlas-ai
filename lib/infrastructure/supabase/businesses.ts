import { createSupabaseServerClient } from "../../supabase/server";

export type ProductionBusiness = {
  id: string;
  owner_id: string;
  business_name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  timezone: string;
  created_at: string;
};

export async function getBusinessesForCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("businesses")
    .select("id, owner_id, business_name, industry, website, phone, email, timezone, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data as ProductionBusiness[];
}

export async function createBusiness(input: {
  businessName: string;
  industry?: string;
  website?: string;
  phone?: string;
  email?: string;
  timezone?: string;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw userError;
  }
  if (!user) {
    throw new Error("Authentication required to create a business.");
  }

  const { data, error } = await supabase
    .from("businesses")
    .insert({
      owner_id: user.id,
      business_name: input.businessName,
      industry: input.industry ?? null,
      website: input.website ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      timezone: input.timezone ?? "Asia/Kolkata",
    })
    .select("id, owner_id, business_name, industry, website, phone, email, timezone, created_at")
    .single();

  if (error) {
    throw error;
  }

  return data as ProductionBusiness;
}
