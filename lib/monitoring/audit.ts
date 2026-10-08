import { createClient } from "@supabase/supabase-js";

import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from "@/lib/supabase/env";

export type AuditEvent = {
  businessId: string;
  actorUserId?: string | null;
  eventType: string;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
};

function getAdminClient() {
  const { url } = getSupabasePublicEnv();
  return createClient(url, getSupabaseServiceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function recordAuditEvent(event: AuditEvent) {
  try {
    const supabase = getAdminClient();
    const { error } = await supabase.rpc("record_audit_log", {
      p_business_id: event.businessId,
      p_actor_user_id: event.actorUserId ?? null,
      p_event_type: event.eventType,
      p_action: event.action,
      p_resource_type: event.resourceType ?? null,
      p_resource_id: event.resourceId ?? null,
      p_metadata: event.metadata ?? {},
    });

    if (error) console.error("[audit] failed to record event", error.message);
  } catch (error) {
    console.error("[audit] failed to initialize audit logging", error);
  }
}
