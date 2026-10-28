"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { listProductionRevenueCustomers, listProductionRevenueEvents } from "@/lib/revenue/api";
import type { RevenueEvent } from "@/lib/revenue/types";

const EVENT_LABELS: Record<RevenueEvent["type"], string> = {
  OPPORTUNITY_CREATED: "Opportunity",
  LEAD_CREATED: "Lead",
  FOLLOW_UP_EXECUTED: "Follow-up",
  APPOINTMENT_BOOKED: "Appointment",
  CUSTOMER_CONVERTED: "Customer",
  REVENUE_REALIZED: "Revenue",
  REFUND: "Refund",
};

type RevenueCustomer = {
  id: string;
  name: string | null;
  status: string;
  converted_at: string;
};

export default function RevenuePage() {
  const [events, setEvents] = useState<RevenueEvent[]>([]);
  const [customers, setCustomers] = useState<RevenueCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [source, setSource] = useState("");
  const [recording, setRecording] = useState(false);
  const [success, setSuccess] = useState("");

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [nextEvents, nextCustomers] = await Promise.all([
        listProductionRevenueEvents(),
        listProductionRevenueCustomers(),
      ]);
      setEvents(nextEvents);
      setCustomers(nextCustomers);
      setSelectedCustomerId((current) => current || nextCustomers[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load revenue data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const recordRevenue = async () => {
    setError(null);
    setSuccess("");
    const numericAmount = Number(amount);
    if (!selectedCustomerId) {
      setError("Select a customer before recording revenue.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a positive revenue amount.");
      return;
    }

    setRecording(true);
    try {
      const response = await fetch(`/api/revenue/customers/${selectedCustomerId}/realize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ amount: numericAmount, currency, source: source.trim() || undefined }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Unable to record revenue outcome.");
      setAmount("");
      setSource("");
      setSuccess("Revenue outcome recorded.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to record revenue outcome.");
    } finally {
      setRecording(false);
    }
  };

  const metrics = useMemo(() => {
    const gross = events
      .filter((event) => event.type === "REVENUE_REALIZED")
      .reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
    const refunds = events
      .filter((event) => event.type === "REFUND")
      .reduce((sum, event) => sum + Math.max(0, event.amount ?? 0), 0);
    const opportunities = events.filter((event) => event.type === "OPPORTUNITY_CREATED").length;
    const leads = events.filter((event) => event.type === "LEAD_CREATED").length;
    const appointments = events.filter((event) => event.type === "APPOINTMENT_BOOKED").length;
    const conversions = events.filter((event) => event.type === "CUSTOMER_CONVERTED").length;

    return {
      gross,
      refunds,
      net: Math.max(0, gross - refunds),
      opportunities,
      leads,
      appointments,
      conversions,
      conversionRate: opportunities ? conversions / opportunities : 0,
    };
  }, [events]);

  const sourcePerformance = useMemo(() => {
    const groups = new Map<string, { source: string; revenue: number; events: number }>();
    for (const event of events.filter((item) => item.type === "REVENUE_REALIZED")) {
      const source = event.source || event.channel || "Unattributed";
      const current = groups.get(source) ?? { source, revenue: 0, events: 0 };
      current.revenue += Math.max(0, event.amount ?? 0);
      current.events += 1;
      groups.set(source, current);
    }
    return [...groups.values()].sort((a, b) => b.revenue - a.revenue);
  }, [events]);

  const recentEvents = events.slice(0, 8);
  const currencyForDisplay = events.find((event) => event.currency)?.currency ?? "INR";
  const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: currencyForDisplay, maximumFractionDigits: 0 }).format(value);

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-[1500px] px-5 py-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3 text-sm text-zinc-500">
              <Link href="/dashboard" className="transition hover:text-zinc-200">Atlas AI</Link>
              <span>/</span>
              <span>Revenue</span>
            </div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Revenue outcomes</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Measure what the production revenue lifecycle is actually producing, from opportunities through customers and realized revenue.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => void refresh()} disabled={loading} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.07] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
            <Link href="/dashboard" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200">Dashboard</Link>
          </div>
        </header>

        {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}
        {success ? <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{success}</div> : null}

        <section aria-label="Revenue metrics" className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <Metric label="Net revenue" value={money(metrics.net)} detail="Gross less refunds" emphasis />
          <Metric label="Gross revenue" value={money(metrics.gross)} detail="Realized revenue" />
          <Metric label="Customers" value={customers.length} detail="Production customer records" />
          <Metric label="Appointments" value={metrics.appointments} detail="Booked events" />
          <Metric label="Opportunities" value={metrics.opportunities} detail="Discovery events" />
          <Metric label="Conversion" value={`${(metrics.conversionRate * 100).toFixed(1)}%`} detail="Customers / opportunities" />
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
          <div>
            <p className="text-sm text-zinc-500">Customer outcome</p>
            <h2 className="mt-2 text-2xl font-semibold">Record realized revenue</h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-500">Record a real revenue outcome against an authenticated production customer. This does not execute a payment or billing provider.</p>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr_120px_1fr_auto] lg:items-end">
            <label className="text-sm text-zinc-400">Customer<select value={selectedCustomerId} onChange={(event) => setSelectedCustomerId(event.target.value)} disabled={!customers.length || recording} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-zinc-200 outline-none"><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name || "Unnamed customer"}</option>)}</select></label>
            <label className="text-sm text-zinc-400">Amount<input value={amount} onChange={(event) => setAmount(event.target.value)} disabled={recording} inputMode="decimal" placeholder="25000" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-zinc-200 outline-none" /></label>
            <label className="text-sm text-zinc-400">Currency<select value={currency} onChange={(event) => setCurrency(event.target.value)} disabled={recording} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-zinc-200 outline-none"><option value="INR">INR</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option></select></label>
            <label className="text-sm text-zinc-400">Source<input value={source} onChange={(event) => setSource(event.target.value)} disabled={recording} placeholder="Website, referral…" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-zinc-200 outline-none" /></label>
            <button onClick={() => void recordRevenue()} disabled={recording || !customers.length} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:opacity-50">{recording ? "Recording…" : "Record revenue"}</button>
          </div>
          {!customers.length && !loading ? <p className="mt-4 text-sm text-zinc-600">Convert a completed appointment to a customer before recording revenue.</p> : null}
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-sm text-zinc-500">Source performance</p><h2 className="mt-2 text-2xl font-semibold">Where realized revenue comes from</h2></div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-600">Production events</span>
            </div>
            <div className="mt-7 space-y-4">
              {sourcePerformance.length ? sourcePerformance.map((item) => {
                const width = metrics.gross ? `${Math.max(4, (item.revenue / metrics.gross) * 100)}%` : "4%";
                return <div key={item.source}><div className="flex items-center justify-between gap-4 text-sm"><span className="truncate text-zinc-300">{item.source}</span><span className="shrink-0 font-medium text-zinc-100">{money(item.revenue)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-emerald-400" style={{ width }} /></div><p className="mt-1 text-xs text-zinc-600">{item.events} realized event{item.events === 1 ? "" : "s"}</p></div>;
              }) : <Empty text="No realized revenue events have been recorded yet." />}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <p className="text-sm text-zinc-500">Lifecycle coverage</p>
            <h2 className="mt-2 text-2xl font-semibold">Outcome funnel</h2>
            <div className="mt-7 space-y-4"><FunnelRow label="Opportunities" value={metrics.opportunities} /><FunnelRow label="Leads" value={metrics.leads} /><FunnelRow label="Appointments" value={metrics.appointments} /><FunnelRow label="Customers" value={metrics.conversions} /><FunnelRow label="Revenue events" value={events.filter((event) => event.type === "REVENUE_REALIZED").length} /></div>
            <div className="mt-7 rounded-2xl border border-white/[0.07] bg-black/10 p-4 text-sm text-zinc-500">Revenue outcomes are persisted as production lifecycle events linked to the customer and originating lead. Payment-provider execution remains outside this milestone.</div>
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Recent outcomes</p><h2 className="mt-2 text-2xl font-semibold">Latest revenue lifecycle events</h2></div><span className="text-xs text-zinc-600">{metrics.refunds ? `${money(metrics.refunds)} refunded` : "No refunds recorded"}</span></div>
          {loading ? <div className="py-12 text-center text-sm text-zinc-600">Loading production revenue…</div> : recentEvents.length ? <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-white/10 text-xs uppercase tracking-[0.14em] text-zinc-600"><th className="pb-3 pr-4 font-medium">Event</th><th className="pb-3 pr-4 font-medium">Source</th><th className="pb-3 pr-4 font-medium">Amount</th><th className="pb-3 pr-4 font-medium">Occurred</th><th className="pb-3 font-medium">Link</th></tr></thead><tbody>{recentEvents.map((event) => <tr key={event.id} className="border-b border-white/[0.06] last:border-0"><td className="py-4 pr-4 font-medium text-zinc-300">{EVENT_LABELS[event.type]}</td><td className="py-4 pr-4 text-zinc-500">{event.source || event.channel || "—"}</td><td className="py-4 pr-4 text-zinc-200">{event.amount ? money(event.amount) : "—"}</td><td className="py-4 pr-4 text-zinc-600">{new Date(event.occurredAt).toLocaleDateString("en-IN")}</td><td className="py-4 text-zinc-600">{event.customerId || event.leadId || event.opportunityId ? "Lifecycle linked" : "Unlinked"}</td></tr>)}</tbody></table></div> : <Empty text="No production revenue events yet. Record a customer outcome or realized revenue event to populate this view." />}
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between"><span>Atlas AI · production revenue outcomes</span><div className="flex gap-4"><Link href="/dashboard" className="transition hover:text-zinc-300">Dashboard</Link><Link href="/opportunities" className="transition hover:text-zinc-300">Opportunities</Link><Link href="/leads" className="transition hover:text-zinc-300">Leads</Link></div></footer>
      </div>
    </main>
  );
}

function Metric({ label, value, detail, emphasis = false }: { label: string; value: string | number; detail: string; emphasis?: boolean }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className={`mt-4 text-2xl font-semibold tracking-tight ${emphasis ? "text-emerald-300" : "text-zinc-100"}`}>{value}</p><p className="mt-2 text-xs text-zinc-600">{detail}</p></div>;
}

function FunnelRow({ label, value }: { label: string; value: number }) {
  return <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] px-4 py-3"><span className="text-sm text-zinc-400">{label}</span><span className="font-semibold text-zinc-100">{value}</span></div>;
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-zinc-600">{text}</div>;
}
