"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProductionRevenueIntelligence } from "@/lib/intelligence/api";
import type { RevenueIntelligenceSnapshot } from "@/lib/intelligence/types";

export default function IntelligencePage() {
  const [snapshot, setSnapshot] = useState<RevenueIntelligenceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void getProductionRevenueIntelligence()
        .then(setSnapshot)
        .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to load intelligence."))
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-[1400px] px-5 py-8 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-7 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex gap-3 text-sm text-zinc-500"><Link href="/dashboard" className="hover:text-zinc-200">Atlas AI</Link><span>/</span><span>Intelligence</span></div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Revenue intelligence</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Deterministic recommendations from your production revenue lifecycle. No fabricated attribution, no black-box actions.</p>
          </div>
          <Link href="/revenue" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/[0.07]">Revenue dashboard</Link>
        </header>

        {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}
        {loading ? <div className="py-16 text-center text-sm text-zinc-600">Analyzing production revenue events…</div> : null}
        {snapshot ? <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Opportunities" value={snapshot.funnel.opportunities} />
            <Stat label="Appointments" value={snapshot.funnel.appointments} />
            <Stat label="Customers" value={snapshot.funnel.customers} />
            <Stat label="Customer rate" value={`${(snapshot.funnel.customerRate * 100).toFixed(1)}%`} />
          </section>

          <section className="mt-5 grid gap-5 lg:grid-cols-2">
            <Panel title="Recommendations" subtitle="Actionable signals generated from production data">
              {snapshot.recommendations.length ? <div className="space-y-3">{snapshot.recommendations.map((item) => <article key={item.id} className="rounded-2xl border border-white/[0.07] bg-black/10 p-5">
                <div className="flex items-center justify-between gap-3"><span className="text-xs uppercase tracking-[0.14em] text-zinc-600">{item.type.replaceAll("_", " ")}</span><span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">{item.severity}</span></div>
                <h2 className="mt-3 text-lg font-semibold text-zinc-200">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-500">{item.reason}</p>
                <p className="mt-3 text-sm text-zinc-400"><span className="text-zinc-600">Expected impact:</span> {item.expectedImpact}</p>
                <p className="mt-2 text-xs text-zinc-600">Confidence {(item.confidence * 100).toFixed(0)}%</p>
              </article>)}</div> : <Empty text="No recommendations yet. Atlas needs enough production activity before it recommends a change." />}
            </Panel>

            <Panel title="Source performance" subtitle="Revenue efficiency by source">
              {snapshot.sources.length ? <div className="space-y-3">{snapshot.sources.map((item) => <div key={item.source} className="flex items-center justify-between rounded-2xl border border-white/[0.07] px-4 py-4"><div><p className="font-medium text-zinc-300">{item.source}</p><p className="mt-1 text-xs text-zinc-600">{item.opportunities} opportunities · {item.customers} customers</p></div><div className="text-right"><p className="font-semibold text-zinc-100">{formatMoney(item.revenue)}</p><p className="mt-1 text-xs text-zinc-600">{formatMoney(item.revenuePerOpportunity)} / opportunity</p></div></div>)}</div> : <Empty text="No source performance data is available yet." />}
            </Panel>
          </section>

          <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <p className="text-sm text-zinc-500">Channel performance</p>
            <h2 className="mt-2 text-2xl font-semibold">Revenue efficiency by channel</h2>
            <div className="mt-6 overflow-x-auto">{snapshot.channels.length ? <table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b border-white/10 text-xs uppercase tracking-[0.14em] text-zinc-600"><th className="pb-3 pr-4 font-medium">Channel</th><th className="pb-3 pr-4 font-medium">Touchpoints</th><th className="pb-3 pr-4 font-medium">Customers</th><th className="pb-3 pr-4 font-medium">Revenue</th><th className="pb-3 font-medium">Revenue / touchpoint</th></tr></thead><tbody>{snapshot.channels.map((item) => <tr key={item.channel} className="border-b border-white/[0.06] last:border-0"><td className="py-4 pr-4 font-medium text-zinc-300">{item.channel}</td><td className="py-4 pr-4 text-zinc-500">{item.touchpoints}</td><td className="py-4 pr-4 text-zinc-500">{item.customers}</td><td className="py-4 pr-4 text-zinc-200">{formatMoney(item.revenue)}</td><td className="py-4 text-zinc-400">{formatMoney(item.revenuePerTouchpoint)}</td></tr>)}</tbody></table> : <Empty text="No channel performance data is available yet." />}</div>
          </section>
        </> : null}

        <footer className="mt-8 border-t border-white/10 pt-6 text-xs text-zinc-600">Generated from authenticated production revenue events · {snapshot ? new Date(snapshot.generatedAt).toLocaleString("en-IN") : "—"}</footer>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className="mt-4 text-2xl font-semibold text-zinc-100">{value}</p></div>;
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8"><p className="text-sm text-zinc-500">{subtitle}</p><h2 className="mt-2 text-2xl font-semibold">{title}</h2><div className="mt-6">{children}</div></section>;
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-zinc-600">{text}</div>;
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}
