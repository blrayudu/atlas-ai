import { NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX = {
  businessName: 120,
  industry: 120,
  website: 240,
  phone: 40,
  email: 240,
  timezone: 80,
};

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  return NextResponse.json({
    workspace: {
      id: business.id,
      businessName: business.business_name,
      industry: business.industry ?? "",
      website: business.website ?? "",
      phone: business.phone ?? "",
      email: business.email ?? "",
      timezone: business.timezone,
    },
  });
}

export async function PATCH(request: Request) {
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const businessName = clean(input.businessName, MAX.businessName);
  const industry = clean(input.industry, MAX.industry);
  const website = clean(input.website, MAX.website);
  const phone = clean(input.phone, MAX.phone);
  const email = clean(input.email, MAX.email);
  const timezone = clean(input.timezone, MAX.timezone);

  if (!businessName) return NextResponse.json({ error: "Business name is required" }, { status: 400 });
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (website && !/^https?:\/\//i.test(website)) return NextResponse.json({ error: "Website must start with http:// or https://" }, { status: 400 });
  if (!timezone) return NextResponse.json({ error: "Timezone is required" }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("businesses")
    .update({
      business_name: businessName,
      industry: industry || null,
      website: website || null,
      phone: phone || null,
      email: email || null,
      timezone,
    })
    .eq("id", business.id)
    .eq("owner_id", business.owner_id)
    .select("id, business_name, industry, website, phone, email, timezone")
    .single();

  if (error) return NextResponse.json({ error: "Unable to save workspace settings" }, { status: 500 });

  return NextResponse.json({
    workspace: {
      id: data.id,
      businessName: data.business_name,
      industry: data.industry ?? "",
      website: data.website ?? "",
      phone: data.phone ?? "",
      email: data.email ?? "",
      timezone: data.timezone,
    },
  });
}
