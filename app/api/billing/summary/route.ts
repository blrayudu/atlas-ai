import { NextResponse } from "next/server";

import { getAuthenticatedUser, getCurrentBusiness } from "@/lib/auth/tenant";
import { getBusinessSubscription } from "@/lib/billing/stripe";
import { getPlanDefinition } from "@/lib/billing/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const [user, business] = await Promise.all([getAuthenticatedUser(), getCurrentBusiness()]);
    if (!user || !business) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_usage_snapshot", {
      target_business_id: business.id,
    });

    if (error) return NextResponse.json({ error: "Unable to load usage." }, { status: 500 });

    const snapshot = Array.isArray(data) ? data[0] : data;
    const subscription = await getBusinessSubscription(business.id);
    const plan = getPlanDefinition(snapshot?.plan || subscription?.plan);

    return NextResponse.json({
      business: {
        id: business.id,
        name: business.business_name,
      },
      plan: {
        id: plan.id,
        name: plan.name,
        description: plan.description,
        limits: plan.limits,
      },
      subscription: {
        status: snapshot?.status || subscription?.status || "active",
        billingCycle: subscription?.billing_cycle || "monthly",
        currentPeriodEnd: subscription?.current_period_end || null,
        cancelAtPeriodEnd: Boolean(subscription?.cancel_at_period_end),
        hasStripeCustomer: Boolean(subscription?.stripe_customer_id),
      },
      usage: {
        month: snapshot?.month || null,
        aiMessages: snapshot?.ai_messages ?? 0,
        leads: snapshot?.leads ?? 0,
        appointments: snapshot?.appointments ?? 0,
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load billing information." }, { status: 500 });
  }
}
