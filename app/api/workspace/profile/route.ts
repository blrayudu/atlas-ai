import { NextResponse } from "next/server";

import { getCurrentBusiness } from "@/lib/auth/tenant";
import { createEmptyCustomerProfile } from "@/lib/profiles/customer-profile.mjs";
import { parseProfileRequestBody } from "@/lib/profiles/profile-request.mjs";
import {
  ProfileStorageUnavailableError,
  getCustomerProfileForBusiness,
  upsertCustomerProfileForBusiness,
} from "@/lib/profiles/server-repository";
import { hasSupabaseEnv } from "@/lib/supabase/env";

/**
 * Customer / opportunity profile for the signed-in workspace.
 *
 * The business is always resolved server-side from the session; any
 * businessId in the request body is ignored. When Supabase (or the
 * customer_profiles migration) is not available yet, this returns 503 with
 * a machine-readable code so the client can fall back to browser storage
 * and label it honestly instead of pretending the profile is synced.
 */

function storageUnavailable() {
  return NextResponse.json(
    {
      error: "Profile storage is not available yet.",
      code: "PROFILE_STORAGE_UNAVAILABLE",
    },
    { status: 503 },
  );
}

export async function GET() {
  if (!hasSupabaseEnv()) return storageUnavailable();
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const profile = await getCustomerProfileForBusiness(business.id);
    return NextResponse.json({
      profile: profile ?? createEmptyCustomerProfile(business.id),
      stored: Boolean(profile),
      source: "supabase",
    });
  } catch (error) {
    if (error instanceof ProfileStorageUnavailableError) return storageUnavailable();
    throw error;
  }
}

export async function PUT(request: Request) {
  if (!hasSupabaseEnv()) return storageUnavailable();
  const business = await getCurrentBusiness();
  if (!business) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { profile, errors } = parseProfileRequestBody(body, business.id);
  if (!profile) {
    return NextResponse.json(
      { error: errors.join(" "), errors },
      { status: 400 },
    );
  }

  try {
    const saved = await upsertCustomerProfileForBusiness(business.id, profile);
    return NextResponse.json({ profile: saved, stored: true, source: "supabase" });
  } catch (error) {
    if (error instanceof ProfileStorageUnavailableError) return storageUnavailable();
    throw error;
  }
}
