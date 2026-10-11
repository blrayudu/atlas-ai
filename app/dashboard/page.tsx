"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getDashboardMetrics, formatRelativeTime, DASHBOARD_STATUSES } from "@/lib/dashboard/analytics";
import { getLeads } from "@/lib/leads/repository";
import type { Lead, LeadStatus } from "@/lib/leads/types";

const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  HOT: "Hot",
  BOOKED: "Booked",
  CONVERTED: "Converted",
  LOST: "Lost",
};

const STATUS_TONES: Record<LeadStatus, string> = {
  NEW: "bg-zinc-500",
  QUALIFYING: "bg-sky-400",
  QUALIFIED: "bg-indigo-400",
  HOT: "bg-orange-400",
  BOOKED: "bg-emerald-400",
  CONVERTED: "bg-green-300",
  LOST: "bg-red-400",
};

const ENGINE_STEPS = [
  { label: "Discovery", detail: "Source adapters + scheduled runs" },
  { label: "Prioritization", detail: "Fit + intent ranking" },
  { label: "Engagement", detail: "Contactability-aware readiness" },
  { label: "Revenue", detail: "Customer + revenue lifecycle" },
];

export default function DashboardPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [conversationMessages, setConversationMessages] = useState(0);
  const [lastConversationActivity, setLastConversationActivity] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLeads(getLeads());
      try {
        const raw = window.localStorage.getItem("atlas-demo-state");
        if (!raw) return;
        const state = JSON.parse(raw) as { messages?: Array<{ createdAt?: string }> };
        const messages = Array.isArray(state.messages) ? state.messages : [];
        setConversationMessages(messages.length);
        const latest = messages.at(-1)?.createdAt;
        if (latest) setLastConversationActivity(latest);
      } catch {
        setConversationMessages(0);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const metrics = useMemo(() => getDashboardMetrics(leads), [leads]);
  const recentLeads = leads.slice(0, 5);
  const maxStatusCount = Math.max(1, ...DASHBOARD_STATUSES.map((status) => metrics.statusCounts[status]));

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-[1500px] px-5 py-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-zinc-950">A</Link>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-600">Atlas AI</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">Command center</h1>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href="/demo" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.07]">Run demo</Link>
            <Link href="/leads" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200">Open pipeline →</Link>
          </div>
        </header>

        <section className="grid gap-4 py-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-600">Acquisition overview</p>
            <h2 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Know what needs your attention next.</h2>
            <p className="mt-4 max-w-2xl text-zinc-400">Atlas turns discovery and qualification signals into a prioritized pipeline. This view uses the existing lead data already captured by the prototype.</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-500">Engine status</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1 text-xs text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Ready</span>
            </div>
            <div className="mt-6 space-y-4">
              {ENGINE_STEPS.map((step, index) => (
                <div key={step.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 text-[10px] text-zinc-500">{index + 1}</span>
                  <div><p className="text-sm font-medium text-zinc-200">{step.label}</p><p className="mt-1 text-xs text-zinc-600">{step.detail}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="Pipeline metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard label="Opportunities" value={metrics.totalLeads} detail="Captured in current prototype" />
          <MetricCard label="Qualified" value={metrics.qualifiedLeads} detail="Ready for next step" />
          <MetricCard label="High intent" value={metrics.hotLeads} detail="Highest priority leads" emphasis />
          <MetricCard label="Booked" value={metrics.bookedLeads} detail="Appointments captured" />
          <MetricCard label="Conversion" value={`${metrics.conversionRate}%`} detail="Converted / total" />
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-sm text-zinc-500">Opportunity pipeline</p><h2 className="mt-2 text-2xl font-semibold">Where opportunities are now</h2></div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-600">Live local data</span>
            </div>
            <div className="mt-8 space-y-4">
              {DASHBOARD_STATUSES.map((status) => {
                const count = metrics.statusCounts[status];
                const width = `${Math.max(3, (count / maxStatusCount) * 100)}%`;
                return <div key={status} className="grid grid-cols-[90px_1fr_28px] items-center gap-3 text-sm"><span className="text-zinc-400">{STATUS_LABELS[status]}</span><div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full rounded-full ${STATUS_TONES[status]}`} style={{ width }} /></div><span className="text-right font-medium text-zinc-200">{count}</span></div>;
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <p className="text-sm text-zinc-500">Next actions</p>
            <h2 className="mt-2 text-2xl font-semibold">Priority queue</h2>
            <div className="mt-6 space-y-3">
              {recentLeads.length ? recentLeads.slice(0, 3).map((lead) => (
                <div key={lead.id} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4">
                  <div className="flex items-center justify-between gap-3"><span className="font-medium text-zinc-200">{lead.name}</span><span className="text-xs text-zinc-600">Score {lead.score}</span></div>
                  <p className="mt-1 text-xs text-zinc-500">{lead.service || "General enquiry"} · {STATUS_LABELS[lead.status]}</p>
                </div>
              )) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-zinc-600">No opportunities yet. Capture one through the demo to populate the queue.</p>}
            </div>
            <Link href="/leads" className="mt-6 inline-flex text-sm font-semibold text-zinc-300 transition hover:text-white">Review all opportunities →</Link>
          </div>
        </section>

        <section className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <p className="text-sm text-zinc-500">Activity</p>
            <h2 className="mt-2 text-2xl font-semibold">Recent system activity</h2>
            <div className="mt-7 space-y-4">
              <ActivityRow title="Lead pipeline" detail={`${metrics.totalLeads} opportunities currently stored`} />
              <ActivityRow title="Qualification" detail={`${metrics.qualifiedLeads} qualified opportunities available`} />
              <ActivityRow title="Receptionist" detail={`${conversationMessages} messages in the current demo`} />
              <ActivityRow title="Latest conversation" detail={lastConversationActivity ? formatRelativeTime(lastConversationActivity) : "No conversation activity yet"} />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <p className="text-sm text-zinc-500">Automation boundaries</p>
            <h2 className="mt-2 text-2xl font-semibold">Controlled by design</h2>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                "Tenant-scoped workflows",
                "Contactability-aware actions",
                "Retryable job boundaries",
                "Observable run states",
                "Deterministic prioritization",
                "No unrestricted outreach",
              ].map((item) => <div key={item} className="rounded-2xl border border-white/[0.07] px-4 py-4 text-sm text-zinc-400"><span className="mr-2 text-emerald-400">✓</span>{item}</div>)}
            </div>
          </div>
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>Atlas AI · acquisition command center</span>
          <div className="flex gap-4"><Link href="/" className="transition hover:text-zinc-300">Home</Link><Link href="/demo" className="transition hover:text-zinc-300">Demo</Link><Link href="/leads" className="transition hover:text-zinc-300">Leads</Link></div>
        </footer>
      </div>
    </main>
  );
}

function MetricCard({ label, value, detail, emphasis = false }: { label: string; value: string | number; detail: string; emphasis?: boolean }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p><p className="mt-2 text-xs text-zinc-600">{detail}</p></div>;
}

function ActivityRow({ title, detail }: { title: string; detail: string }) {
  return <div className="flex items-start gap-3 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500" /><div><p className="text-sm font-medium text-zinc-300">{title}</p><p className="mt-1 text-xs text-zinc-600">{detail}</p></div></div>;
}
