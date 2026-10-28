"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type BillingSummary = {
  business: { id: string; name: string };
  plan: {
    id: "free" | "pro" | "business";
    name: string;
    description: string;
    limits: { aiMessages: number; leads: number; appointments: number };
  };
  subscription: {
    status: string;
    billingCycle: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    hasStripeCustomer: boolean;
  };
  usage: {
    month: string | null;
    aiMessages: number;
    leads: number;
    appointments: number;
  };
};

type UsageRowProps = {
  label: string;
  value: number;
  limit: number;
};

export default function BillingPage() {
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const loadSummary = async () => {
    const response = await fetch("/api/billing/summary", { cache: "no-store" });
    const payload = (await response.json()) as BillingSummary & { error?: string };
    if (!response.ok) throw new Error(payload.error || "Unable to load billing information.");
    setSummary(payload);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/billing/summary", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as BillingSummary & { error?: string };
        if (!response.ok) throw new Error(payload.error || "Unable to load billing information.");
        if (!cancelled) setSummary(payload);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Unable to load billing information.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const upgrade = async (plan: "pro" | "business") => {
    setBusy(plan);
    setError("");
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error || "Unable to start checkout.");
      window.location.assign(payload.url);
    } catch (checkoutError: unknown) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Unable to start checkout.");
      setBusy("");
    }
  };

  const openPortal = async () => {
    setBusy("portal");
    setError("");
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error || "Unable to open billing portal.");
      window.location.assign(payload.url);
    } catch (portalError: unknown) {
      setError(portalError instanceof Error ? portalError.message : "Unable to open billing portal.");
      setBusy("");
    }
  };

  const renewalLabel = useMemo(() => {
    if (!summary?.subscription.currentPeriodEnd) return "No paid renewal date yet";
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(summary.subscription.currentPeriodEnd));
  }, [summary?.subscription.currentPeriodEnd]);

  if (!summary) {
    return (
      <main className="min-h-screen bg-[#07080a] px-5 py-10 text-zinc-100 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Link href="/dashboard" className="text-sm text-zinc-500 hover:text-zinc-200">← Command center</Link>
          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-8">
            <p className="text-sm text-zinc-400">{error || "Loading billing and usage…"}</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07080a] px-5 py-8 text-zinc-100 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-400">Atlas AI · billing</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Plan & usage</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Track the current workspace plan, monthly entitlements, and billing state. Usage is tenant-scoped to {summary.business.name}.</p>
          </div>
          <Link href="/account" className="text-sm text-zinc-500 hover:text-zinc-200">Account →</Link>
        </header>

        {error && <div className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">{error}</div>}

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="rounded-3xl border border-cyan-400/20 bg-cyan-400/[0.045] p-6 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-cyan-300">Current plan</p>
                <h2 className="mt-2 text-3xl font-semibold">{summary.plan.name}</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">{summary.plan.description}</p>
              </div>
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200">{summary.subscription.status}</span>
            </div>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              <LimitCard label="AI messages" value={summary.plan.limits.aiMessages} />
              <LimitCard label="Leads" value={summary.plan.limits.leads} />
              <LimitCard label="Appointments" value={summary.plan.limits.appointments} />
            </div>
          </article>

          <article className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">Billing status</p>
            <div className="mt-4 space-y-4 text-sm">
              <InfoRow label="Cycle" value={summary.subscription.billingCycle} />
              <InfoRow label="Renewal" value={renewalLabel} />
              <InfoRow label="Cancellation" value={summary.subscription.cancelAtPeriodEnd ? "Ends at period end" : "Not scheduled"} />
            </div>
            {summary.subscription.hasStripeCustomer && (
              <button onClick={openPortal} disabled={busy === "portal"} className="mt-6 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold hover:bg-white/[0.08] disabled:opacity-50">{busy === "portal" ? "Opening…" : "Manage billing"}</button>
            )}
          </article>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">Current month</p>
              <h2 className="mt-2 text-xl font-semibold">Usage against plan limits</h2>
            </div>
            <p className="text-xs text-zinc-600">{summary.usage.month || "Current billing month"}</p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <UsageRow label="AI messages" value={summary.usage.aiMessages} limit={summary.plan.limits.aiMessages} />
            <UsageRow label="Leads" value={summary.usage.leads} limit={summary.plan.limits.leads} />
            <UsageRow label="Appointments" value={summary.usage.appointments} limit={summary.plan.limits.appointments} />
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">Available plans</p>
            <h2 className="mt-2 text-xl font-semibold">Upgrade when the workspace needs more capacity</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">Atlas uses the configured Stripe price for each paid plan. No prices are invented in the application UI.</p>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <PlanAction name="Pro" detail="1,000 AI messages · 500 leads · 100 appointments" active={summary.plan.id === "pro"} busy={busy === "pro"} onClick={() => upgrade("pro")} />
            <PlanAction name="Business" detail="5,000 AI messages · 5,000 leads · 1,000 appointments" active={summary.plan.id === "business"} busy={busy === "business"} onClick={() => upgrade("business")} />
          </div>
        </section>
      </div>
    </main>
  );
}

function LimitCard({ label, value }: { label: string; value: number }) {
  return <div className="rounded-2xl border border-white/[0.08] bg-black/10 p-4"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-lg font-semibold">{value.toLocaleString()}</p><p className="mt-1 text-[11px] text-zinc-600">per month</p></div>;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-3"><span className="text-zinc-500">{label}</span><span className="text-right font-medium text-zinc-300">{value}</span></div>;
}

function UsageRow({ label, value, limit }: UsageRowProps) {
  const percentage = limit > 0 ? Math.min(100, Math.round((value / limit) * 100)) : 0;
  return <div className="rounded-2xl border border-white/[0.08] bg-black/10 p-4"><div className="flex items-center justify-between gap-3"><span className="text-sm font-medium text-zinc-300">{label}</span><span className="text-xs text-zinc-500">{value.toLocaleString()} / {limit.toLocaleString()}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${percentage}%` }} /></div><p className="mt-2 text-[11px] text-zinc-600">{percentage}% used</p></div>;
}

function PlanAction({ name, detail, active, busy, onClick }: { name: string; detail: string; active: boolean; busy: boolean; onClick: () => void }) {
  return <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-black/10 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-medium text-zinc-200">{name}{active && <span className="ml-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 text-[10px] text-cyan-200">Current</span>}</p><p className="mt-1 text-xs text-zinc-500">{detail}</p></div><button onClick={onClick} disabled={active || busy} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40">{active ? "Current plan" : busy ? "Opening…" : `Upgrade to ${name}`}</button></div>;
}
