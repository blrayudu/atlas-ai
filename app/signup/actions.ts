"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function signup(formData: FormData) {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const name = String(formData.get("name") || "").trim();
  const businessName = String(formData.get("businessName") || "").trim();

  if (!email || password.length < 8 || !businessName) {
    redirect(`/signup?error=${encodeURIComponent("Enter a business name, valid email, and password with at least 8 characters.")}`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name, business_name: businessName } },
  });

  if (error) {
    redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  }

  if (data.session) redirect("/onboarding");
  redirect(`/login?next=${encodeURIComponent("/onboarding")}&message=${encodeURIComponent("Check your email to confirm your Atlas account, then sign in to continue onboarding.")}`);
}
