"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Lead, LeadStatus } from "@/lib/leads/types";
import type { Opportunity, OpportunityStatus } from "@/lib/opportunities/types";
import type { RevenueEvent } from "@/lib/revenue/types";
import type { SourcePerformance } from "@/lib/sources/performance";
import { aggregateDashboard } from "@/lib/dashboard/metrics.mjs";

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
  drafts: Array<{ status: string }>;
  draftsAvailable: boolean;
};

export default function DashboardPage() {
  const [data, setData] = useState<ProductionData>({ opportunities: [], leads: [], revenueEvents: [], sources: [], drafts: [], draftsAvailable: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void Promise.all([
        fetch("/api/opportunities", { cache: "no-store" }),
        fetch("/api/leads", { cache: "no-store" }),
        fetch("/api/revenue/events", { cache: "no-store" }),
        fetch("/api/sources/performance", { cache: "no-store" }),
        fetch("/api/outreach", { cache: "no-store" }),
      ])
        .then(async ([opportunitiesResponse, leadsResponse, revenueResponse, sourcesResponse, draftsResponse]) => {
          const responses = [opportunitiesResponse, leadsResponse, revenueResponse, sourcesResponse];
          const payloads = await Promise.all([...responses, draftsResponse].map((response) => response.json().catch(() => ({}))));
          if (responses.some((response) => !response.ok)) throw new Error("Unable to load the production command center.");
          setData({
            opportunities: payloads[0].opportunities ?? [],
            leads: payloads[1].leads ?? [],
            revenueEvents: payloads[2].events ?? [],
            sources: payloads[3].sources ?? [],
            drafts: payloads[4].drafts ?? [],
            draftsAvailable: draftsResponse.ok,
          });
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load the production command center."))
        .finally(() => setLoading(false));
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const agg = useMemo(() => aggregateDashboard({ opportunities: data.opportunities, leads: data.leads, drafts: data.drafts, revenueEvents: data.revenueEvents }), [data]);
  const metrics = useMemo(() => buildMetrics(data, agg), [data, agg]);
  const maxStatusCount = Math.max(1, ...OPPORTUNITY_STATUSES.map((status) => metrics.statusCounts[status]));
  const currency = data.sources[0]?.currency ?? data.revenueEvents.find((event) => event.currency)?.currency ?? "INR";
  const setupComplete = data.sources.some((source) => source.enabled && source.status === "READY");

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto flex max-w-[1600px] gap-0 px-4 sm:px-6 lg:px-8">
        <aside className="hidden w-56 shrink-0 border-r border-white/10 py-7 pr-6 lg:block">
          <Link href="/" className="flex items-center gap-3 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-zinc-950">A</span>
            <span className="font-semibold tracking-tight">Atlas AI</span>
          </Link>
          <nav className="mt-10 space-y-1" aria-label="Command center navigation">
            <NavItem href="/dashboard" label="Command center" active />
            <NavItem href="/opportunities" label="Opportunities" />
            <NavItem href="/leads" label="Leads" />
            <NavItem href="/buyers" label="Buyer watchlist" />
            <NavItem href="/conversations" label="Conversations" />
            <NavItem href="/appointments" label="Appointments" />
            <NavItem href="/revenue" label="Revenue" />
          </nav>
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="px-2 text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-400">Workspace</p>
            <div className="mt-2 space-y-1">
              <NavItem href="/sources" label="Sources" />
              <NavItem href="/workspace" label="Business setup" />
              <NavItem href="/settings" label="Settings" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 py-5 lg:py-7 lg:pl-7">
          <header className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-400">Atlas AI · Revenue Engine</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Command center</h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/sources" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200">Manage sources</Link>
              <Link href="/opportunities" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950">Review opportunities →</Link>
            </div>
          </header>

          {error ? <div className="mt-5 rounded-2xl border border-red-400/20 bg-red-400/[0.05] px-4 py-3 text-sm text-red-300">{error}</div> : null}

          {loading ? (
            <div className="mt-7 rounded-3xl border border-white/10 bg-white/[0.025] p-8 text-sm text-zinc-500">Loading production command center…</div>
          ) : (
            <>
              <section className="grid gap-4 py-7 xl:grid-cols-[1fr_360px]">
                <div>
                  <p className="text-sm text-zinc-500">Business outcome overview</p>
                  <h2 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Turn demand into customers and revenue.</h2>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">One production view across discovery, qualification, leads, conversion, and revenue. Every number below comes from the authenticated workspace.</p>
                  <div className="mt-5 flex flex-wrap gap-2 text-xs">
                    <StatusPill label="Production data" value="Live" tone="emerald" />
                    <StatusPill label="Source setup" value={setupComplete ? "Ready" : "Action needed"} tone={setupComplete ? "emerald" : "amber"} />
                    <StatusPill label="Tenant boundary" value="Enforced server-side" tone="zinc" />
                  </div>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-5">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-400">Engine snapshot</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <Signal label="Sources" value={String(data.sources.length)} />
                    <Signal label="Opportunities" value={String(data.opportunities.length)} />
                    <Signal label="Leads" value={String(data.leads.length)} />
                    <Signal label="Revenue events" value={String(data.revenueEvents.length)} />
                  </div>
                </div>
              </section>

              <section aria-label="Revenue metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Opportunities" value={metrics.opportunities} detail="Production records" />
                <MetricCard label="Qualified" value={metrics.qualified} detail={`${metrics.qualificationRate}% of opportunities`} />
                <MetricCard label="Converted" value={metrics.converted} detail={`${metrics.conversionRate}% of qualified`} emphasis />
                <MetricCard label="Customers" value={metrics.customers} detail="From production outcomes" />
                <MetricCard label="Net revenue" value={money(metrics.netRevenue, currency)} detail="Attributed production revenue" />
                <MetricCard label="Follow-ups due" value={agg.followUpsDueCount} detail={agg.followUpsDueCount ? "Leads waiting on you now" : "Nothing due right now"} emphasis={agg.followUpsDueCount > 0} />
                <MetricCard label="Outreach drafts approved" value={data.draftsAvailable ? agg.draftsApproved : "—"} detail={data.draftsAvailable ? `${agg.draftsPending} awaiting your approval · never auto-sent` : "Outreach storage not available yet"} />
              </section>

              <section aria-label="Follow-ups due" className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div><p className="text-sm text-zinc-400">Follow-ups</p><h2 className="mt-1 text-xl font-semibold">Due now{agg.followUpsDueCount ? ` (${agg.followUpsDueCount})` : ""}</h2></div>
                  <Link href="/leads" className="text-sm font-semibold text-zinc-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded">Open leads →</Link>
                </div>
                <div className="mt-5 space-y-3">
                  {agg.followUpsDue.length ? agg.followUpsDue.slice(0, 8).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-black/10 p-4">
                      <span className="font-medium text-zinc-200">{item.name}</span>
                      <span className="text-xs text-zinc-400">{LEAD_STATUS_LABELS[item.status as LeadStatus] ?? item.status} · due {new Date(item.followUpAt).toLocaleString()}</span>
                    </div>
                  )) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-400">No follow-ups due. Set a follow-up date on a lead and it will surface here when due.</p>}
                  {agg.upcomingFollowUps.length ? <p className="text-xs text-zinc-400">Upcoming: {agg.upcomingFollowUps.map((item) => `${item.name} (${new Date(item.followUpAt).toLocaleDateString()})`).join(" · ")}</p> : null}
                </div>
              </section>

              <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div><p className="text-sm text-zinc-500">Next best actions</p><h2 className="mt-1 text-xl font-semibold">Keep the engine moving</h2></div>
                  <Link href="/revenue/lifecycle" className="text-sm font-semibold text-zinc-400 hover:text-white">View full lifecycle →</Link>
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  <ActionCard step="01" title={setupComplete ? "Review live opportunities" : "Connect a revenue source"} detail={setupComplete ? `${metrics.openOpportunities} active opportunities need attention.` : "Enable a READY source before requesting discovery."} href={setupComplete ? "/opportunities" : "/sources"} />
                  <ActionCard step="02" title="Work the lead pipeline" detail={`${metrics.leadAttention} leads are currently in an actionable state.`} href="/leads" />
                  <ActionCard step="03" title="Measure business outcomes" detail={metrics.revenueEvents ? `${metrics.revenueEvents} production revenue events recorded.` : "No production revenue outcomes recorded yet."} href="/revenue" />
                </div>
              </section>

              <section className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                  <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Opportunity lifecycle</p><h2 className="mt-1 text-xl font-semibold">Where demand is now</h2></div><Link href="/opportunities" className="text-sm font-semibold text-zinc-400 hover:text-white">Open inbox →</Link></div>
                  <div className="mt-7 space-y-3">
                    {OPPORTUNITY_STATUSES.map((status) => {
                      const count = metrics.statusCounts[status];
                      const width = `${Math.max(count ? 3 : 0, (count / maxStatusCount) * 100)}%`;
                      return <div key={status} className="grid grid-cols-[100px_1fr_28px] items-center gap-3 text-sm"><span className="text-zinc-400">{STATUS_LABELS[status]}</span><div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full rounded-full ${STATUS_TONES[status] ?? "bg-zinc-500"}`} style={{ width }} /></div><span className="text-right font-medium text-zinc-200">{count}</span></div>;
                    })}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                  <p className="text-sm text-zinc-500">Priority queue</p>
                  <h2 className="mt-1 text-xl font-semibold">Highest-value opportunities</h2>
                  <div className="mt-5 space-y-3">
                    {metrics.priority.length ? metrics.priority.map((opportunity) => <div key={opportunity.id} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium text-zinc-200">{opportunity.name || "Unnamed opportunity"}</span><span className="text-xs text-orange-300">Score {opportunity.score}</span></div><p className="mt-1 line-clamp-2 text-xs text-zinc-500">{opportunity.summary}</p><p className="mt-2 text-[11px] text-zinc-400">{STATUS_LABELS[opportunity.status]} · {opportunity.source.name}</p></div>) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-400">No active production opportunities yet.</p>}
                  </div>
                  <Link href="/opportunities" className="mt-5 inline-flex text-sm font-semibold text-zinc-300 hover:text-white">Review opportunity inbox →</Link>
                </div>
              </section>

              <section className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                  <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Lead lifecycle</p><h2 className="mt-1 text-xl font-semibold">Qualification and conversion</h2></div><Link href="/leads" className="text-sm font-semibold text-zinc-400 hover:text-white">Open leads →</Link></div>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">{(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((status) => <Signal key={status} label={LEAD_STATUS_LABELS[status]} value={String(metrics.leadStatusCounts[status])} />)}</div>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                  <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-zinc-500">Revenue activity</p><h2 className="mt-1 text-xl font-semibold">Recent production outcomes</h2></div><Link href="/revenue" className="text-sm font-semibold text-zinc-400 hover:text-white">Open revenue →</Link></div>
                  <div className="mt-6 space-y-4">{metrics.recentRevenue.length ? metrics.recentRevenue.map((event) => <ActivityRow key={event.id} title={event.type.replaceAll("_", " ")} detail={`${money(event.amount ?? 0, event.currency ?? currency)} · ${new Date(event.occurredAt).toLocaleString()}`} />) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-400">No revenue outcomes recorded yet.</p>}</div>
                </div>
              </section>

              <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm text-zinc-500">Source performance</p><h2 className="mt-1 text-xl font-semibold">Which sources are creating value?</h2></div><div className="flex gap-4"><Link href="/sources/recommendations" className="text-sm font-semibold text-zinc-400 hover:text-white">Recommendations →</Link><Link href="/sources/funnel" className="text-sm font-semibold text-zinc-400 hover:text-white">Funnel →</Link></div></div>
                <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{data.sources.slice(0, 6).map((source) => <div key={source.sourceId} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium text-zinc-200">{source.sourceName}</span><span className="text-xs text-zinc-400">{source.acceptanceRate}% accepted</span></div><p className="mt-2 text-xs text-zinc-500">{source.accepted} accepted · {source.qualified} qualified · {source.converted} converted</p><p className="mt-3 text-sm font-semibold text-zinc-200">{money(source.netRevenue, source.currency)}</p></div>)}{!data.sources.length ? <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-400">No production sources configured yet.</p> : null}</div>
              </section>

              <footer className="mt-8 border-t border-white/10 py-6 text-xs text-zinc-400"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><span>Atlas AI · production command center</span><div className="flex flex-wrap gap-4"><Link href="/sources" className="hover:text-zinc-300">Sources</Link><Link href="/conversations" className="hover:text-zinc-300">Conversations</Link><Link href="/appointments" className="hover:text-zinc-300">Appointments</Link><Link href="/revenue/lifecycle" className="hover:text-zinc-300">Lifecycle</Link></div></div></footer>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function buildMetrics(data: ProductionData, agg: ReturnType<typeof aggregateDashboard>) {
  const statusCounts = Object.fromEntries(OPPORTUNITY_STATUSES.map((status) => [status, 0])) as Record<OpportunityStatus, number>;
  for (const opportunity of data.opportunities) statusCounts[opportunity.status] += 1;

  const leadStatusCounts = Object.fromEntries(Object.keys(LEAD_STATUS_LABELS).map((status) => [status, 0])) as Record<LeadStatus, number>;
  for (const lead of data.leads) leadStatusCounts[lead.status] += 1;

  const { qualified, converted, netRevenue, customers, openOpportunities, leadAttention } = agg;

  return {
    opportunities: data.opportunities.length,
    qualified,
    converted,
    customers,
    netRevenue,
    revenueEvents: data.revenueEvents.length,
    openOpportunities,
    leadAttention,
    qualificationRate: agg.qualificationRate,
    conversionRate: agg.conversionRate,
    statusCounts,
    leadStatusCounts,
    priority: [...data.opportunities].sort((a, b) => b.score - a.score).filter((opportunity) => !["CONVERTED", "DUPLICATE", "INVALID", "LOST", "DO_NOT_CONTACT"].includes(opportunity.status)).slice(0, 3),
    recentRevenue: [...data.revenueEvents].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 5),
  };
}

function money(value: number, currency: string) {
  return `${currency} ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function NavItem({ href, label, active = false }: { href: string; label: string; active?: boolean }) {
  return <Link href={href} className={`block rounded-xl px-3 py-2.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${active ? "bg-white/[0.08] font-semibold text-white" : "text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200"}`}>{label}</Link>;
}

function StatusPill({ label, value, tone }: { label: string; value: string; tone: "emerald" | "amber" | "zinc" }) {
  const tones = { emerald: "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300", amber: "border-amber-400/20 bg-amber-400/[0.06] text-amber-300", zinc: "border-white/10 bg-white/[0.03] text-zinc-400" };
  return <span className={`rounded-full border px-3 py-1.5 ${tones[tone]}`}><span className="text-zinc-400">{label}: </span>{value}</span>;
}

function ActionCard({ step, title, detail, href }: { step: string; title: string; detail: string; href: string }) {
  return <Link href={href} className="group rounded-2xl border border-white/[0.07] bg-black/10 p-4 transition hover:border-white/15 hover:bg-white/[0.035]"><span className="text-[10px] font-medium tracking-[0.18em] text-zinc-400">{step}</span><h3 className="mt-2 font-medium text-zinc-200 group-hover:text-white">{title}</h3><p className="mt-1 text-xs leading-5 text-zinc-400">{detail}</p><span className="mt-3 inline-flex text-xs font-semibold text-zinc-500 group-hover:text-zinc-300">Open →</span></Link>;
}

function MetricCard({ label, value, detail, emphasis = false }: { label: string; value: string | number; detail: string; emphasis?: boolean }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p><p className="mt-2 text-xs text-zinc-400">{detail}</p></div>;
}

function Signal({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><p className="text-[11px] text-zinc-400">{label}</p><p className="mt-1 text-xl font-semibold text-zinc-200">{value}</p></div>;
}

function ActivityRow({ title, detail }: { title: string; detail: string }) {
  return <div className="flex items-start gap-3 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500" /><div><p className="text-sm font-medium capitalize text-zinc-300">{title}</p><p className="mt-1 text-xs text-zinc-400">{detail}</p></div></div>;
}
