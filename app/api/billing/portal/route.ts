import { NextResponse } from "next/server";

import { createPortalSession } from "@/lib/billing/stripe";
import { getAuthenticatedUser, getCurrentBusiness } from "@/lib/auth/tenant";
import { recordAuditEvent } from "@/lib/monitoring/audit";

export async function POST() {
  try {
    const [user, business] = await Promise.all([getAuthenticatedUser(), getCurrentBusiness()]);
    if (!user || !business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const session = await createPortalSession(business.id);

    await recordAuditEvent({
      businessId: business.id,
      actorUserId: user.id,
      eventType: "billing",
      action: "portal_opened",
      resourceType: "subscription",
    });

    return NextResponse.json({ url: session.url });
  } catch {
    return NextResponse.json({ error: "Unable to open billing portal." }, { status: 500 });
  }
}
