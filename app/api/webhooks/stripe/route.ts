import { NextRequest, NextResponse } from "next/server";

import {
  markSubscriptionCanceled,
  syncStripeSubscription,
  verifyStripeWebhookSignature,
} from "@/lib/billing/stripe";
import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

const RATE_LIMIT = { windowMs: 60_000, maxRequests: 60 };

type StripeEvent = {
  id: string;
  type: string;
  data?: { object?: Record<string, unknown> };
};

type StripeSubscriptionPayload = {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: number;
  items?: { data?: Array<{ price?: { id?: string } }> };
};

export async function POST(request: NextRequest) {
  const result = checkRateLimit(getClientKey(request, "webhook-stripe"), RATE_LIMIT);
  if (!result.allowed) return rateLimitResponse(result.retryAfter);

  try {
    const rawBody = await request.text();
    if (rawBody.length > 512_000) {
      return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
    }

    if (!verifyStripeWebhookSignature(rawBody, request.headers.get("stripe-signature"))) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as StripeEvent;
    const object = event.data?.object;

    if (event.type === "checkout.session.completed" && object) {
      const subscriptionId = typeof object.subscription === "string" ? object.subscription : null;
      if (subscriptionId) {
        return NextResponse.json({ received: true, action: "subscription_sync_deferred" });
      }
    }

    if (
      (event.type === "customer.subscription.created" ||
        event.type === "customer.subscription.updated" ||
        event.type === "customer.subscription.paused" ||
        event.type === "customer.subscription.resumed") &&
      object
    ) {
      await syncStripeSubscription(object as unknown as StripeSubscriptionPayload);
    }

    if (event.type === "customer.subscription.deleted" && object) {
      const subscription = object as unknown as StripeSubscriptionPayload;
      await markSubscriptionCanceled(subscription.id, subscription.customer);
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Unable to process Stripe webhook." }, { status: 500 });
  }
}
