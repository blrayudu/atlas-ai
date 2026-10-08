import { createHmac, timingSafeEqual } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { getPlanDefinition, type PlanId } from "@/lib/billing/plans";
import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from "@/lib/supabase/env";

const stripeApiBase = "https://api.stripe.com/v1";

function getStripeSecretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured.");
  return key;
}

function getAppUrl() {
  const url = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL;
  if (!url) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  return url.replace(/\/$/, "");
}

export function getStripePriceId(plan: PlanId) {
  if (plan === "pro") return process.env.STRIPE_PRO_PRICE_ID || null;
  if (plan === "business") return process.env.STRIPE_BUSINESS_PRICE_ID || null;
  return null;
}

export function getPlanFromPriceId(priceId: string | null | undefined): PlanId {
  if (priceId && priceId === process.env.STRIPE_BUSINESS_PRICE_ID) return "business";
  if (priceId && priceId === process.env.STRIPE_PRO_PRICE_ID) return "pro";
  return "free";
}

async function stripeRequest<T>(path: string, body?: URLSearchParams, method = "POST"): Promise<T> {
  const response = await fetch(`${stripeApiBase}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getStripeSecretKey()}`,
      ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    body: body?.toString(),
    cache: "no-store",
  });

  const data = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || "Stripe request failed.");
  return data;
}

type StripeCustomer = { id: string };
type StripeCheckoutSession = { id: string; url: string | null };
type StripePortalSession = { url: string };

type StripeSubscription = {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: number;
  items?: { data?: Array<{ price?: { id?: string } }> };
};

function getAdminClient() {
  const { url } = getSupabasePublicEnv();
  return createClient(url, getSupabaseServiceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getBusinessSubscription(businessId: string) {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("business_id, plan, status, billing_cycle, stripe_customer_id, stripe_subscription_id, current_period_end, cancel_at_period_end")
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) throw new Error("Unable to load subscription.");
  return data;
}

export async function createCheckoutSession(input: {
  businessId: string;
  email?: string | null;
  plan: Exclude<PlanId, "free">;
}) {
  const priceId = getStripePriceId(input.plan);
  if (!priceId) throw new Error(`Stripe price is not configured for ${input.plan}.`);

  const existing = await getBusinessSubscription(input.businessId);
  let customerId = existing?.stripe_customer_id || null;

  if (!customerId) {
    const customerBody = new URLSearchParams();
    customerBody.set("metadata[business_id]", input.businessId);
    if (input.email) customerBody.set("email", input.email);
    const customer = await stripeRequest<StripeCustomer>("/customers", customerBody);
    customerId = customer.id;

    const supabase = getAdminClient();
    const { error } = await supabase
      .from("subscriptions")
      .update({ stripe_customer_id: customerId })
      .eq("business_id", input.businessId);
    if (error) throw new Error("Unable to save Stripe customer.");
  }

  const body = new URLSearchParams();
  body.set("mode", "subscription");
  body.set("customer", customerId);
  body.set("line_items[0][price]", priceId);
  body.set("line_items[0][quantity]", "1");
  body.set("success_url", `${getAppUrl()}/dashboard?billing=success`);
  body.set("cancel_url", `${getAppUrl()}/pricing?billing=cancelled`);
  body.set("client_reference_id", input.businessId);
  body.set("metadata[business_id]", input.businessId);
  body.set("metadata[plan]", input.plan);
  body.set("subscription_data[metadata][business_id]", input.businessId);
  body.set("subscription_data[metadata][plan]", input.plan);

  return stripeRequest<StripeCheckoutSession>("/checkout/sessions", body);
}

export async function createPortalSession(businessId: string) {
  const subscription = await getBusinessSubscription(businessId);
  if (!subscription?.stripe_customer_id) throw new Error("No Stripe customer is linked to this business.");

  const body = new URLSearchParams();
  body.set("customer", subscription.stripe_customer_id);
  body.set("return_url", `${getAppUrl()}/dashboard`);
  return stripeRequest<StripePortalSession>("/billing_portal/sessions", body);
}

function parseStripeSignature(header: string) {
  const parts = header.split(",");
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0) return null;
  return { timestamp, signatures };
}

export function verifyStripeWebhookSignature(payload: string, signatureHeader: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const parsed = parseStripeSignature(signatureHeader);
  if (!parsed) return false;

  const timestamp = Number(parsed.timestamp);
  if (!Number.isFinite(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const expected = createHmac("sha256", secret)
    .update(`${parsed.timestamp}.${payload}`, "utf8")
    .digest("hex");

  return parsed.signatures.some((candidate) => {
    if (candidate.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(candidate, "utf8"), Buffer.from(expected, "utf8"));
  });
}

export async function syncStripeSubscription(subscription: StripeSubscription) {
  const customerId = subscription.customer;
  const priceId = subscription.items?.data?.[0]?.price?.id;
  const plan = getPlanFromPriceId(priceId);
  const businessId = await findBusinessId(subscription.id, customerId);
  if (!businessId) throw new Error("Unable to map Stripe subscription to an Atlas business.");

  const supabase = getAdminClient();
  const { error } = await supabase.rpc("apply_subscription_state", {
    target_business_id: businessId,
    target_plan: plan,
    target_status: subscription.status,
    target_stripe_customer_id: customerId,
    target_stripe_subscription_id: subscription.id,
    target_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    target_cancel_at_period_end: subscription.cancel_at_period_end,
  });
  if (error) throw new Error("Unable to sync Stripe subscription state.");

  return { businessId, plan, status: subscription.status, limits: getPlanDefinition(plan).limits };
}

async function findBusinessId(subscriptionId: string, customerId: string) {
  const supabase = getAdminClient();
  const bySubscription = await supabase
    .from("subscriptions")
    .select("business_id")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();
  if (bySubscription.data?.business_id) return bySubscription.data.business_id;

  const byCustomer = await supabase
    .from("subscriptions")
    .select("business_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  return byCustomer.data?.business_id || null;
}

export async function markSubscriptionCanceled(subscriptionId: string, customerId: string) {
  const businessId = await findBusinessId(subscriptionId, customerId);
  if (!businessId) throw new Error("Unable to map canceled Stripe subscription to an Atlas business.");

  const supabase = getAdminClient();
  const { error } = await supabase.rpc("apply_subscription_state", {
    target_business_id: businessId,
    target_plan: "free",
    target_status: "canceled",
    target_stripe_customer_id: customerId,
    target_stripe_subscription_id: subscriptionId,
    target_current_period_end: null,
    target_cancel_at_period_end: false,
  });
  if (error) throw new Error("Unable to mark subscription canceled.");

  return businessId;
}
