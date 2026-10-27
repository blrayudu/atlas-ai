"use client";

import { useEffect, useMemo, useState } from "react";
import type { SourcePerformance } from "@/lib/sources/performance";

const money = (value: number, currency: string) => `${currency} ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const rate = (value: number, total: number) => (total ? Number(((value / total) * 100).toFixed(1)) : 0);

export default function SourceRevenueFunnelPage() {
  const [sources, setSources] = useState<SourcePerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/sources/performance", { cache: "no-store" })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error ?? "Unable to load source funnel.");
          setSources(data.sources ?? []);
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load source funnel."))
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const totals = useMemo(() => sources.reduce((acc, source) => ({
    discovered: acc.discovered + source.discovered,
    accepted: acc.accepted + source.accepted,
    qualified: acc.qualified + source.qualified,
    converted: acc.converted + source.converted,
    netRevenue: acc.netRevenue + source.netRevenue,
  }), { discovered: 0, accepted: 0, qualified: 0, converted: 0, netRevenue: 0 }), [sources]);

  const currency = sources[0]?.currency ?? "INR";

  return (
    <main className="min-h-screen bg-[#07080a] px-6 py-10 text-zinc-100 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-white/10 pb-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">Atlas Revenue Engine · RE-81</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Source-to-revenue funnel</h1>
          <p className="mt-3 max-w-3xl text-zinc-400">Follow discovery from raw opportunities through acceptance, qualification, conversion, and attributed revenue.</p>
        </header>

        {error && <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300">{error}</div>}

        {loading ? (
          <div className="mt-8 rounded-2xl border border-white/10 p-6 text-zinc-500">Loading funnel…</div>
        ) : (
          <>
            <section className="mt-8 grid gap-4 md:grid-cols-5">
              {[
                ["Discovered", totals.discovered, "100%"],
                ["Accepted", totals.accepted, `${rate(totals.accepted, totals.discovered)}% of discovered`],
                ["Qualified", totals.qualified, `${rate(totals.qualified, totals.accepted)}% of accepted`],
                ["Converted", totals.converted, `${rate(totals.converted, totals.qualified)}% of qualified`],
                ["Net revenue", money(totals.netRevenue, currency), "attributed"],
              ].map(([label, value, detail]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                  <p className="text-xs uppercase tracking-wide text-zinc-600">{label}</p>
                  <p className="mt-3 text-2xl font-semibold text-zinc-100">{value}</p>
                  <p className="mt-2 text-xs text-zinc-500">{detail}</p>
                </div>
              ))}
            </section>

            {sources.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-zinc-500">No discovery sources configured yet.</div>
            ) : (
              <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1000px] text-left text-sm">
                    <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-zinc-600">
                      <tr>
                        <th className="px-5 py-4">Source</th><th className="px-5 py-4">Discovery → accepted</th><th className="px-5 py-4">Accepted → qualified</th><th className="px-5 py-4">Qualified → converted</th><th className="px-5 py-4">Net revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sources.map((source) => (
                        <tr key={source.sourceId} className="border-b border-white/5 last:border-0">
                          <td className="px-5 py-5"><p className="font-medium text-zinc-200">{source.sourceName}</p><p className="mt-1 text-xs text-zinc-600">{source.sourceKey} · {source.enabled ? "enabled" : "disabled"}</p></td>
                          <td className="px-5 py-5 text-zinc-300">{source.discovered} → {source.accepted} <span className="ml-2 text-xs text-zinc-600">{source.acceptanceRate}%</span></td>
                          <td className="px-5 py-5 text-zinc-300">{source.accepted} → {source.qualified} <span className="ml-2 text-xs text-zinc-600">{rate(source.qualified, source.accepted)}%</span></td>
                          <td className="px-5 py-5 text-zinc-300">{source.qualified} → {source.converted} <span className="ml-2 text-xs text-zinc-600">{rate(source.converted, source.qualified)}%</span></td>
                          <td className="px-5 py-5 font-medium text-zinc-100">{money(source.netRevenue, source.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
            <p className="mt-5 text-xs leading-5 text-zinc-600">The funnel reuses the existing tenant-scoped source performance boundary. Revenue remains attributed only when a revenue event is linked to an opportunity produced by the source.</p>
          </>
        )}
      </div>
    </main>
  );
}
