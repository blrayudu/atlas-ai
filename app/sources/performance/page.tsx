"use client";

import { useEffect, useState } from "react";
import type { SourcePerformance } from "@/lib/sources/performance";

const money = (value: number, currency: string) => `${currency} ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function SourcePerformancePage() {
  const [sources, setSources] = useState<SourcePerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/sources/performance", { cache: "no-store" })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error ?? "Unable to load source performance.");
          setSources(data.sources ?? []);
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load source performance."))
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="min-h-screen bg-[#07080a] px-6 py-10 text-zinc-100 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-white/10 pb-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">Atlas Revenue Engine</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Source performance</h1>
          <p className="mt-3 max-w-3xl text-zinc-400">See which approved discovery sources produce accepted opportunities, qualified demand, conversions, and attributed revenue.</p>
        </header>

        {error && <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300">{error}</div>}

        {loading ? (
          <div className="mt-8 rounded-2xl border border-white/10 p-6 text-zinc-500">Loading source performance…</div>
        ) : sources.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-zinc-500">No discovery sources configured yet.</div>
        ) : (
          <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-zinc-600">
                  <tr>
                    <th className="px-5 py-4">Source</th><th className="px-5 py-4">Runs</th><th className="px-5 py-4">Accepted</th><th className="px-5 py-4">Quality</th><th className="px-5 py-4">Qualified</th><th className="px-5 py-4">Converted</th><th className="px-5 py-4">Net revenue</th><th className="px-5 py-4">Revenue / accepted</th>
                  </tr>
                </thead>
                <tbody>
                  {sources.map((source) => (
                    <tr key={source.sourceId} className="border-b border-white/5 last:border-0">
                      <td className="px-5 py-5"><p className="font-medium text-zinc-200">{source.sourceName}</p><p className="mt-1 text-xs text-zinc-600">{source.sourceKey} · {source.status} · {source.enabled ? "enabled" : "disabled"}</p></td>
                      <td className="px-5 py-5 text-zinc-400">{source.runCount}</td>
                      <td className="px-5 py-5"><span className="text-zinc-200">{source.accepted}</span><span className="ml-2 text-xs text-zinc-600">/{source.discovered} discovered</span></td>
                      <td className="px-5 py-5"><span className="text-zinc-200">{source.acceptanceRate}%</span><span className="ml-2 text-xs text-zinc-600">{source.rejected} rejected</span></td>
                      <td className="px-5 py-5 text-zinc-400">{source.qualified}</td>
                      <td className="px-5 py-5 text-zinc-400">{source.converted}</td>
                      <td className="px-5 py-5 font-medium text-zinc-200">{money(source.netRevenue, source.currency)}</td>
                      <td className="px-5 py-5 text-zinc-400">{money(source.revenuePerAccepted, source.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <p className="mt-5 text-xs leading-5 text-zinc-600">Revenue is attributed only when a revenue event is linked to an opportunity produced by the source. Unlinked revenue is intentionally excluded rather than guessed.</p>
      </div>
    </main>
  );
}
