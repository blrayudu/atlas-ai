import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { getSupabasePublicEnv, getSupabaseServiceRoleKey, hasSupabaseEnv } from "@/lib/supabase/env";

export const runtime = "nodejs";

export async function GET() {
  const startedAt = Date.now();

  if (!hasSupabaseEnv()) {
    return NextResponse.json(
      { status: "degraded", checks: { supabase: "not_configured" }, latencyMs: Date.now() - startedAt },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const { url } = getSupabasePublicEnv();
    const supabase = createClient(url, getSupabaseServiceRoleKey(), {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await supabase.from("businesses").select("id").limit(1);

    if (error) throw error;

    return NextResponse.json(
      { status: "ok", checks: { supabase: "ok" }, latencyMs: Date.now() - startedAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { status: "degraded", checks: { supabase: "error" }, latencyMs: Date.now() - startedAt },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
