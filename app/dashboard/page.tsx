"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Lead, LeadStatus } from "@/lib/leads/types";
import type { Opportunity, OpportunityStatus } from "@/lib/opportunities/types";
import type { RevenueEvent } from "@/lib/revenue/types";
import type { SourcePerformance } from "@/lib/sources/performance";

const OPPORTUNITY_STATUSES: OpportunityStatus[] = [
  "DISCOVERED",
  "REVIEWED",
  "CONTACTABLE",
  "ENGAGED",
  "QUALIFYING",
  "QUALIFIED",
  "HOT",
  "BOOKED",
  "CONVERTED",
  "DUPLICATE",
  "INVALID",
  "LOST",
  "DO_NOT_CONTACT",
];

const STATUS_LABELS: Record<OpportunityStatus, string> = {
  DISCOVERED: "Discovered",
  REVIEWED: "Reviewed",
  CONTACTABLE: "Contactable",
  ENGAGED: "Engaged",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  HOT: "Hot",
  BOOKED: "Booked",
  CONVERTED: "Converted",
  DUPLICATE: "Duplicate",
  INVALID: "Invalid",
  LOST: "Lost",
  DO_NOT_CONTACT: "Do not contact",
};

const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  HOT: "Hot",
  BOOKED: "Booked",
  CONVERTED: "Converted",
  LOST: "Lost",
};

const STATUS_TONES: Partial<Record<OpportunityStatus, string>> = {
  DISCOVERED: "bg-zinc-500",
  REVIEWED: "bg-slate-400",
  CONTACTABLE: "bg-sky-400",
  ENGAGED: "bg-cyan-400",
  QUALIFYING: "bg-indigo-400",
  QUALIFIED: "bg-violet-400",
  HOT: "bg-orange-400",
  BOOKED: "bg-emerald-400",
  CONVERTED: "bg-green-300",
  DUPLICATE: "bg-zinc-700",
  INVALID: "bg-red-400",
  LOST: "bg-red-500",
  DO_NOT_CONTACT: "bg-red-700",
};

type ProductionData = {
  opportunities: Opportunity[];
  leads: Lead[];
  revenueEvents: RevenueEvent[];
  sources: SourcePerformance[];
};

export default function DashboardPage() {
  const [data, setData] = useState<ProductionData>({ opportunities: [], leads: [], revenueEvents: [], sources: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void Promise.all([
        fetch("/api/opportunities", { cache: "no-store" }),
        fetch("/api/leads", { cache: "no-store" }),
        fetch("/api/revenue/events", { cache: "no-store" }),
        fetch("/api/sources/performance", { cache: "no-store" }),
      ])
        .then(async ([opportunitiesResponse, leadsResponse, revenueResponse, sourcesResponse]) => {
          const responses = [opportunitiesResponse, leadsResponse, revenueResponse, sourcesResponse];
          const payloads = await Promise.all(responses.map((response) => response.json()));
          const failed = responses.find((response) => !response.ok);
          if (failed) throw new Error("Unable to load the production command center.");

          setData({
            opportunities: payloads[0].opportunities ?? [],
            leads: payloads[1].leads ?? [],
            revenueEvents: payloads[2].events ?? [],
            sources: payloads[3].sources ?? [],
          });
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load the production command center."))
        .finally(() => setLoading(false));
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const metrics = useMemo(() => buildMetrics(data), [data]);
  const maxStatusCount = Math.max(1, ...OPPORTUNITY_STATUSES.map((status) => metrics.statusCounts[status]));
  const currency = data.sources[0]?.currency ?? data.revenueEvents.find((event) => event.currency)?.currency ?? "INR";

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-[1500px] px-5 py-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-zinc-950">A</Link>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-600">Atlas AI · RE-82</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">Revenue command center</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/sources" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200">Manage sources</Link>
            <Link href="/sources/funnel" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950">Open revenue funnel →</Link>
          </div>
        </header>

        {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.05] px-4 py-3 text-sm text-red-300">{error}</div> : null}

        {loading ? (
          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-8 text-sm text-zinc-500">Loading production command center…</div>
        ) : (
          <>
            <section className="grid gap-4 py-8 lg:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-600">Production revenue engine</p>
                <h2 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">See the real pipeline, not demo state.</h2>
                <p className="mt-4 max-w-2xl text-zinc-400">This command center reads the authenticated business&apos;s production opportunities, leads, discovery sources, and revenue events.</p>
              </div>
              <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/[0.04] p-6">
                <div className="flex items-center justify-between"><span className="text-sm text-zinc-400">Production boundary</span><span className="rounded-full border border-emerald-400/20 px-3 py-1 text-xs text-emerald-300">Live</span></div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Signal label="Sources" value={String(data.sources.length)} />
                  <Signal label="Opportunities" value={String(data.opportunities.length)} />
                  <Signal label="Leads" value={String(data.leads.length)} />
                  <Signal label="Revenue events" value={String(data.revenueEvents.length)} />
                </div>
              </div>
            </section>

            <section aria-label="Revenue metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <MetricCard label="Opportunities" value={metrics.opportunities} detail="Production records" />
              <MetricCard label="Qualified" value={metrics.qualified} detail={`${metrics.qualificationRate}% of opportunities`} />
              <MetricCard label="Converted" value={metrics.converted} detail={`${metrics.conversionRate}% of qualified`} emphasis />
              <MetricCard label="Customers" value={metrics.customers} detail="From revenue events" />
              <MetricCard label="Net revenue" value={money(metrics.netRevenue, currency)} detail="Attributed production revenue" />
            </section>

            <section className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Opportunity lifecycle</p><h2 className="mt-2 text-2xl font-semibold">Where demand is now</h2></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-600">Production</span></div>
                <div className="mt-8 space-y-4">
                  {OPPORTUNITY_STATUSES.map((status) => {
                    const count = metrics.statusCounts[status];
                    const width = `${Math.max(count ? 3 : 0, (count / maxStatusCount) * 100)}%`;
                    return <div key={status} className="grid grid-cols-[100px_1fr_28px] items-center gap-3 text-sm"><span className="text-zinc-400">{STATUS_LABELS[status]}</span><div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full rounded-full ${STATUS_TONES[status] ?? "bg-zinc-500"}`} style={{ width }} /></div><span className="text-right font-medium text-zinc-200">{count}</span></div>;
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
                <p className="text-sm text-zinc-500">Priority queue</p>
                <h2 className="mt-2 text-2xl font-semibold">Highest-value opportunities</h2>
                <div className="mt-6 space-y-3">
                  {metrics.priority.length ? metrics.priority.map((opportunity) => <div key={opportunity.id} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium text-zinc-200">{opportunity.name || "Unnamed opportunity"}</span><span className="text-xs text-orange-300">Score {opportunity.score}</span></div><p className="mt-1 line-clamp-2 text-xs text-zinc-500">{opportunity.summary}</p><p className="mt-2 text-[11px] text-zinc-700">{STATUS_LABELS[opportunity.status]} · {opportunity.source.name}</p></div>) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-600">No production opportunities yet.</p>}
                </div>
                <Link href="/opportunities" className="mt-6 inline-flex text-sm font-semibold text-zinc-300 transition hover:text-white">Review opportunity inbox →</Link>
              </div>
            </section>

            <section className="mt-5 grid gap-5 lg:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Lead lifecycle</p><h2 className="mt-2 text-2xl font-semibold">Qualification and conversion</h2></div><Link href="/leads" className="text-sm font-semibold text-zinc-400 hover:text-white">Open leads →</Link></div>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((status) => <Signal key={status} label={LEAD_STATUS_LABELS[status]} value={String(metrics.leadStatusCounts[status])} />)}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Revenue activity</p><h2 className="mt-2 text-2xl font-semibold">Recent production outcomes</h2></div><Link href="/revenue" className="text-sm font-semibold text-zinc-400 hover:text-white">Open revenue →</Link></div>
                <div className="mt-7 space-y-4">
                  {metrics.recentRevenue.length ? metrics.recentRevenue.map((event) => <ActivityRow key={event.id} title={event.type.replaceAll("_", " ")} detail={`${money(event.amount ?? 0, event.currency ?? currency)} · ${new Date(event.occurredAt).toLocaleString()}`} />) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-600">No revenue events recorded yet.</p>}
                </div>
              </div>
            </section>

            <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm text-zinc-500">Source performance</p><h2 className="mt-2 text-2xl font-semibold">Which sources are creating value?</h2></div><div className="flex gap-3"><Link href="/sources/recommendations" className="text-sm font-semibold text-zinc-400 hover:text-white">Recommendations →</Link><Link href="/sources/funnel" className="text-sm font-semibold text-zinc-400 hover:text-white">Funnel →</Link></div></div>
              <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.sources.slice(0, 6).map((source) => <div key={source.sourceId} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium text-zinc-200">{source.sourceName}</span><span className="text-xs text-zinc-600">{source.acceptanceRate}% accepted</span></div><p className="mt-2 text-xs text-zinc-500">{source.accepted} accepted · {source.qualified} qualified · {source.converted} converted</p><p className="mt-3 text-sm font-semibold text-zinc-200">{money(source.netRevenue, source.currency)}</p></div>)}
                {!data.sources.length ? <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-600">No production sources configured yet.</p> : null}
              </div>
            </section>

            <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between"><span>Atlas AI · production revenue command center</span><div className="flex gap-4"><Link href="/" className="hover:text-zinc-300">Home</Link><Link href="/sources" className="hover:text-zinc-300">Sources</Link><Link href="/revenue" className="hover:text-zinc-300">Revenue</Link></div></footer>
          </>
        )}
      </div>
    </main>
  );
}

function buildMetrics(data: ProductionData) {
  const statusCounts = Object.fromEntries(OPPORTUNITY_STATUSES.map((status) => [status, 0])) as Record<OpportunityStatus, number>;
  for (const opportunity of data.opportunities) statusCounts[opportunity.status] += 1;

  const leadStatusCounts = Object.fromEntries(Object.keys(LEAD_STATUS_LABELS).map((status) => [status, 0])) as Record<LeadStatus, number>;
  for (const lead of data.leads) leadStatusCounts[lead.status] += 1;

  const qualified = statusCounts.QUALIFIED + statusCounts.HOT + statusCounts.BOOKED + statusCounts.CONVERTED;
  const converted = statusCounts.CONVERTED;
  const netRevenue = data.revenueEvents.reduce((total, event) => total + (event.type === "REFUND" ? -(event.amount ?? 0) : event.amount ?? 0), 0);
  const customers = new Set(data.revenueEvents.filter((event) => event.type === "CUSTOMER_CONVERTED" && event.customerId).map((event) => event.customerId)).size;

  return {
    opportunities: data.opportunities.length,
    qualified,
    converted,
    customers,
    netRevenue,
    qualificationRate: data.opportunities.length ? Number(((qualified / data.opportunities.length) * 100).toFixed(1)) : 0,
    conversionRate: qualified ? Number(((converted / qualified) * 100).toFixed(1)) : 0,
    statusCounts,
    leadStatusCounts,
    priority: [...data.opportunities].sort((a, b) => b.score - a.score).filter((opportunity) => !["CONVERTED", "DUPLICATE", "INVALID", "LOST", "DO_NOT_CONTACT"].includes(opportunity.status)).slice(0, 3),
    recentRevenue: [...data.revenueEvents].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 5),
  };
}

function money(value: number, currency: string) {
  return `${currency} ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function MetricCard({ label, value, detail, emphasis = false }: { label: string; value: string | number; detail: string; emphasis?: boolean }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p><p className="mt-2 text-xs text-zinc-600">{detail}</p></div>;
}

function Signal({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-1 text-xl font-semibold text-zinc-200">{value}</p></div>;
}

function ActivityRow({ title, detail }: { title: string; detail: string }) {
  return <div className="flex items-start gap-3 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500" /><div><p className="text-sm font-medium text-zinc-300">{title}</p><p className="mt-1 text-xs text-zinc-600">{detail}</p></div></div>;
}
