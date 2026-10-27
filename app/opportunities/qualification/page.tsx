"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Opportunity } from "@/lib/opportunities/types";
import type { QualificationResult } from "@/lib/opportunities/qualification";

type QualificationResponse = {
  opportunityId: string;
  qualification: QualificationResult;
};

type StateFilter = "ALL" | QualificationResult["state"];

const STATES: StateFilter[] = ["ALL", "READY", "NEEDS_REVIEW", "BLOCKED"];

export default function QualificationOperationsPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [results, setResults] = useState<Record<string, QualificationResult>>({});
  const [filter, setFilter] = useState<StateFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/opportunities?status=ALL", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Unable to load opportunities.");
        const items = (data.opportunities ?? []) as Opportunity[];
        const evaluations = await Promise.all(
          items.map(async (opportunity) => {
            const qualificationResponse = await fetch(
              `/api/opportunities/qualification?id=${encodeURIComponent(opportunity.id)}`,
              { cache: "no-store" },
            );
            const qualificationData = await qualificationResponse.json().catch(() => ({}));
            if (!qualificationResponse.ok) throw new Error(qualificationData.error ?? "Unable to evaluate qualification.");
            return [opportunity.id, qualificationData.qualification as QualificationResult] as const;
          }),
        );
        if (!active) return;
        setOpportunities(items);
        setResults(Object.fromEntries(evaluations));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to load qualification data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(
    () => opportunities.filter((opportunity) => filter === "ALL" || results[opportunity.id]?.state === filter),
    [filter, opportunities, results],
  );

  const counts = useMemo(() => {
    const values = Object.values(results);
    return {
      total: values.length,
      ready: values.filter((result) => result.state === "READY").length,
      review: values.filter((result) => result.state === "NEEDS_REVIEW").length,
      blocked: values.filter((result) => result.state === "BLOCKED").length,
    };
  }, [results]);

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-3 text-sm text-zinc-500">
              <Link href="/dashboard" className="hover:text-zinc-200">Atlas AI</Link>
              <span>/</span>
              <Link href="/opportunities" className="hover:text-zinc-200">Opportunities</Link>
              <span>/</span>
              <span>Qualification</span>
            </div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Qualification</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Production opportunities evaluated against the current lead-readiness policy.</p>
          </div>
          <Link href="/opportunities" className="rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-zinc-300 hover:bg-white/[0.04]">Back to opportunities</Link>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Evaluated" value={counts.total} detail="Production opportunities" />
          <Metric label="Lead-ready" value={counts.ready} detail="All required criteria pass" />
          <Metric label="Needs review" value={counts.review} detail="One or more criteria fail" />
          <Metric label="Blocked" value={counts.blocked} detail="Terminal or restricted state" />
        </section>

        {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
          <div className="flex flex-wrap gap-2">
            {STATES.map((state) => (
              <button key={state} onClick={() => setFilter(state)} className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${filter === state ? "border-white/20 bg-white text-zinc-950" : "border-white/10 text-zinc-500 hover:text-zinc-200"}`}>
                {state === "ALL" ? "All" : state === "NEEDS_REVIEW" ? "Needs review" : state === "READY" ? "Lead-ready" : "Blocked"}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-zinc-600">Evaluating production opportunities…</div>
          ) : visible.length ? (
            <div className="mt-5 space-y-3">
              {visible.map((opportunity) => {
                const result = results[opportunity.id];
                const failed = result?.criteria.filter((criterion) => !criterion.passed).length ?? 0;
                return (
                  <article key={opportunity.id} className="rounded-2xl border border-white/[0.08] bg-black/10 p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-medium text-zinc-200">{opportunity.name || "Unidentified opportunity"}</h2>
                          <StateBadge state={result?.state ?? "NEEDS_REVIEW"} />
                        </div>
                        <p className="mt-2 text-xs text-zinc-600">{[opportunity.serviceIntent, opportunity.location, opportunity.source.name].filter(Boolean).join(" · ")}</p>
                        <p className="mt-3 text-sm leading-6 text-zinc-500">{result?.summary}</p>
                      </div>
                      <div className="shrink-0 text-right"><p className="text-xs text-zinc-600">Score</p><p className="mt-1 text-2xl font-semibold">{result?.score ?? opportunity.score}</p></div>
                    </div>
                    <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {(result?.criteria ?? []).map((criterion) => (
                        <div key={criterion.key} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                          <div className="flex items-center justify-between gap-2"><span className="text-xs text-zinc-500">{criterion.label}</span><span className={`text-xs font-semibold ${criterion.passed ? "text-emerald-300" : "text-red-300"}`}>{criterion.passed ? "PASS" : "REVIEW"}</span></div>
                          <p className="mt-2 text-xs leading-5 text-zinc-600">{criterion.reason}</p>
                        </div>
                      ))}
                    </div>
                    {failed > 0 ? <p className="mt-4 text-xs text-zinc-600">{failed} criterion{failed === 1 ? "" : "s"} currently require{failed === 1 ? "s" : ""} attention.</p> : null}
                  </article>
                );
              })}
            </div>
          ) : <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-zinc-600">No opportunities match this qualification state.</div>}
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-xs text-zinc-600">{detail}</p></div>;
}

function StateBadge({ state }: { state: QualificationResult["state"] }) {
  const label = state === "NEEDS_REVIEW" ? "Needs review" : state === "READY" ? "Lead-ready" : "Blocked";
  const tone = state === "READY" ? "text-emerald-300 border-emerald-400/20 bg-emerald-400/10" : state === "BLOCKED" ? "text-red-300 border-red-400/20 bg-red-400/10" : "text-amber-300 border-amber-400/20 bg-amber-400/10";
  return <span className={`rounded-full border px-2 py-0.5 text-[10px] ${tone}`}>{label}</span>;
}
