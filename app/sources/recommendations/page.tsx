"use client";

import { useEffect, useState } from "react";
import type { SourceRecommendation } from "@/lib/sources/recommendations";

export default function SourceRecommendationsPage() {
  const [items, setItems] = useState<SourceRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch("/api/sources/recommendations", { cache: "no-store" })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error ?? "Unable to load recommendations.");
          setItems(data.recommendations ?? []);
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load recommendations."))
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="min-h-screen bg-[#07080a] px-6 py-10 text-zinc-100 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="border-b border-white/10 pb-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">Atlas Revenue Engine</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Source optimization</h1>
          <p className="mt-3 max-w-3xl text-zinc-400">Deterministic recommendations based on source health, quality, conversion, and realized revenue. Atlas does not change sources automatically.</p>
        </header>
        {error && <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-300">{error}</div>}
        {loading ? <div className="mt-8 rounded-2xl border border-white/10 p-6 text-zinc-500">Loading recommendations…</div> : items.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-zinc-500">No recommendations yet. Run an approved source to establish performance history.</div> : <section className="mt-8 grid gap-4">{items.map((item) => <article key={`${item.sourceId}-${item.type}`} className="rounded-2xl border border-white/10 bg-white/[0.025] p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.18em] text-zinc-600">{item.sourceName}</p><h2 className="mt-2 text-xl font-semibold">{item.title}</h2></div><span className={`rounded-full px-3 py-1 text-xs ${item.priority === "HIGH" ? "bg-red-400/10 text-red-300" : item.priority === "MEDIUM" ? "bg-amber-400/10 text-amber-300" : "bg-white/5 text-zinc-500"}`}>{item.priority}</span></div><p className="mt-4 max-w-3xl text-sm leading-6 text-zinc-400">{item.reason}</p><div className="mt-5 text-xs text-zinc-600">{item.type} · {item.metric}</div></article>)}</section>}
        <p className="mt-5 text-xs leading-5 text-zinc-600">Recommendations are advisory only. Any source enablement, query change, run request, or health reset remains an explicit owner action.</p>
      </div>
    </main>
  );
}
