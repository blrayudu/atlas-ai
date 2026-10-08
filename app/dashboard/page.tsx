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
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">Atlas AI · Overview</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Good to see you.</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">A live snapshot of your prototype lead pipeline and receptionist activity.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/demo" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.07]">Open demo</Link>
            <Link href="/leads" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200">View leads →</Link>
          </div>
        </header>

        <section aria-label="Key performance indicators" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard label="Total leads" value={metrics.totalLeads} detail="All captured enquiries" />
          <MetricCard label="Qualified" value={metrics.qualifiedLeads} detail="Ready for follow-up" />
          <MetricCard label="Hot leads" value={metrics.hotLeads} detail="Highest intent" emphasis />
          <MetricCard label="Booked" value={metrics.bookedLeads} detail="Appointments simulated" />
          <MetricCard label="Conversion" value={`${metrics.conversionRate}%`} detail="Converted / total" />
        </section>

        <section className="mt-8 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-zinc-500">Lead analytics</p>
                <h2 className="mt-2 text-2xl font-semibold">Pipeline distribution</h2>
              </div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-500">Local prototype data</span>
            </div>

            <div className="mt-8 space-y-4">
              {DASHBOARD_STATUSES.map((status) => {
                const count = metrics.statusCounts[status];
                const width = `${Math.max(3, (count / maxStatusCount) * 100)}%`;
                return (
                  <div key={status} className="grid grid-cols-[90px_1fr_28px] items-center gap-3 text-sm">
                    <span className="text-zinc-400">{STATUS_LABELS[status]}</span>
                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className={`h-full rounded-full ${STATUS_TONES[status]}`} style={{ width }} />
                    </div>
                    <span className="text-right font-medium text-zinc-200">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <p className="text-sm text-zinc-500">Conversation summary</p>
            <h2 className="mt-2 text-2xl font-semibold">Receptionist activity</h2>
            <div className="mt-8 space-y-5">
              <SummaryRow label="Messages in current demo" value={conversationMessages} />
              <SummaryRow label="Leads captured" value={metrics.totalLeads} />
              <SummaryRow label="Latest activity" value={lastConversationActivity ? formatRelativeTime(lastConversationActivity) : "No activity yet"} />
            </div>
            <Link href="/demo" className="mt-8 inline-flex text-sm font-semibold text-zinc-200 transition hover:text-white">Continue a conversation →</Link>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm text-zinc-500">Recent activity</p>
              <h2 className="mt-2 text-2xl font-semibold">Latest leads</h2>
            </div>
            <Link href="/leads" className="text-sm font-semibold text-zinc-400 transition hover:text-zinc-100">Open full pipeline →</Link>
          </div>

          {recentLeads.length ? (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-zinc-600">
                  <tr>
                    <th className="pb-3 pr-4 font-medium">Lead</th>
                    <th className="pb-3 pr-4 font-medium">Service</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 pr-4 font-medium">Score</th>
                    <th className="pb-3 text-right font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeads.map((lead) => (
                    <tr key={lead.id} className="border-b border-white/[0.06] last:border-0">
                      <td className="py-4 pr-4"><div className="font-medium text-zinc-200">{lead.name}</div><div className="mt-1 text-xs text-zinc-600">{lead.contact}</div></td>
                      <td className="py-4 pr-4 text-zinc-400">{lead.service || "General enquiry"}</td>
                      <td className="py-4 pr-4"><span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-zinc-300">{STATUS_LABELS[lead.status]}</span></td>
                      <td className="py-4 pr-4 font-medium text-zinc-200">{lead.score}</td>
                      <td className="py-4 text-right text-zinc-600">{formatRelativeTime(lead.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
              <p className="font-medium text-zinc-300">No leads yet</p>
              <p className="mt-2 text-sm text-zinc-500">Run the receptionist demo to capture your first qualified lead.</p>
              <Link href="/demo" className="mt-5 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950">Try the demo →</Link>
            </div>
          )}
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>Atlas AI prototype · deterministic local data</span>
          <Link href="/" className="transition hover:text-zinc-300">Back to home</Link>
        </footer>
      </div>
    </main>
  );
}

function MetricCard({ label, value, detail, emphasis = false }: { label: string; value: string | number; detail: string; emphasis?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p>
      <p className="mt-2 text-xs text-zinc-600">{detail}</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0">
      <span className="text-sm text-zinc-500">{label}</span>
      <span className="text-sm font-medium text-zinc-200">{value}</span>
    </div>
  );
}
