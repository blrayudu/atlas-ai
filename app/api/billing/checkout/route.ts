import { NextRequest, NextResponse } from "next/server";

import { createCheckoutSession } from "@/lib/billing/stripe";
import { getAuthenticatedUser, getCurrentBusiness } from "@/lib/auth/tenant";
import { recordAuditEvent } from "@/lib/monitoring/audit";
import type { PlanId } from "@/lib/billing/plans";

export async function POST(request: NextRequest) {
  try {
    const [user, business] = await Promise.all([getAuthenticatedUser(), getCurrentBusiness()]);
    if (!user || !business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const body = (await request.json()) as { plan?: string };
    const plan = body.plan;
    if (plan !== "pro" && plan !== "business") {
      return NextResponse.json({ error: "A paid plan is required." }, { status: 400 });
    }

    const session = await createCheckoutSession({
      businessId: business.id,
      email: business.email,
      plan: plan as Exclude<PlanId, "free">,
    });

    if (!session.url) return NextResponse.json({ error: "Stripe did not return a checkout URL." }, { status: 502 });

    await recordAuditEvent({
      businessId: business.id,
      actorUserId: user.id,
      eventType: "billing",
      action: "checkout_started",
      resourceType: "subscription",
      metadata: { plan },
    });

    return NextResponse.json({ url: session.url });
  } catch {
    return NextResponse.json({ error: "Unable to start checkout." }, { status: 500 });
  }
}
