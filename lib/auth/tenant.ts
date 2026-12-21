import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { resolveTenantBusiness } from "./tenant-guard.mjs";

export type TenantBusiness = {
  id: string;
  owner_id: string;
  business_name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  timezone: string;
  widget_public_key: string;
  widget_allowed_origins: string[];
};

export async function getAuthenticatedUser() {
  if (!hasSupabaseEnv()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function getCurrentBusiness(): Promise<TenantBusiness | null> {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("businesses")
    .select(
      "id, owner_id, business_name, industry, website, phone, email, timezone, widget_public_key, widget_allowed_origins",
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("Unable to load the current business.");
  // Defence-in-depth on top of the owner-scoped query + RLS: never treat a
  // row owned by someone else as the current tenant.
  return resolveTenantBusiness(
    data ? [data as TenantBusiness] : [],
    user.id,
  ) as TenantBusiness | null;
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireCurrentBusiness() {
  await requireAuthenticatedUser();
  const business = await getCurrentBusiness();
  if (!business) redirect("/onboarding");
  return business;
}
