"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { DiscoveryRun, DiscoverySource, DiscoveryRunStatus } from "@/lib/sources/types";

const STATUS_ORDER: Array<DiscoveryRunStatus | "ALL"> = ["ALL", "REQUESTED", "RUNNING", "SUCCEEDED", "FAILED", "DEFERRED", "CANCELLED"];

const STATUS_TONE: Record<DiscoveryRunStatus, string> = {
  REQUESTED: "text-sky-300 border-sky-400/20 bg-sky-400/10",
  RUNNING: "text-indigo-300 border-indigo-400/20 bg-indigo-400/10",
  SUCCEEDED: "text-emerald-300 border-emerald-400/20 bg-emerald-400/10",
  FAILED: "text-red-300 border-red-400/20 bg-red-400/10",
  DEFERRED: "text-amber-300 border-amber-400/20 bg-amber-400/10",
  CANCELLED: "text-zinc-400 border-white/10 bg-white/[0.04]",
};

export default function DiscoveryRunsPage() {
  const [runs, setRuns] = useState<DiscoveryRun[]>([]);
  const [sources, setSources] = useState<DiscoverySource[]>([]);
  const [status, setStatus] = useState<DiscoveryRunStatus | "ALL">("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [runResponse, sourceResponse] = await Promise.all([
        fetch("/api/sources/runs", { cache: "no-store" }),
        fetch("/api/sources", { cache: "no-store" }),
      ]);
      if (!runResponse.ok || !sourceResponse.ok) throw new Error("Unable to load discovery operations.");
      const [runData, sourceData] = await Promise.all([runResponse.json(), sourceResponse.json()]);
      setRuns(runData.runs ?? []);
      setSources(sourceData.sources ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load discovery operations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => refresh());
  }, [refresh]);

  const sourceMap = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources]);
  const visibleRuns = useMemo(
    () => runs.filter((run) => status === "ALL" || run.status === status),
    [runs, status],
  );
  const metrics = useMemo(() => ({
    total: runs.length,
    active: runs.filter((run) => ["REQUESTED", "RUNNING"].includes(run.status)).length,
    succeeded: runs.filter((run) => run.status === "SUCCEEDED").length,
    failed: runs.filter((run) => run.status === "FAILED").length,
    created: runs.reduce((sum, run) => sum + run.createdCount, 0),
  }), [runs]);

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-3 text-sm text-zinc-500"><Link href="/dashboard" className="hover:text-zinc-200">Atlas AI</Link><span>/</span><Link href="/sources" className="hover:text-zinc-200">Sources</Link><span>/</span><span>Run Operations</span></div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Discovery runs</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Monitor production discovery execution, outcomes, and opportunity yield without exposing provider internals or credentials.</p>
          </div>
          <div className="flex gap-2"><Link href="/sources" className="rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-300 hover:bg-white/[0.04]">Source controls</Link><Link href="/opportunities" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Opportunity inbox →</Link></div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Metric label="Runs" value={metrics.total} detail="Recent tenant-scoped history" />
          <Metric label="Active" value={metrics.active} detail="Requested or running" />
          <Metric label="Succeeded" value={metrics.succeeded} detail="Completed successfully" />
          <Metric label="Failed" value={metrics.failed} detail="Controlled failures" />
          <Metric label="Opportunities" value={metrics.created} detail="Created by these runs" emphasis />
        </section>

        {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-sm text-zinc-500">Production execution history</p><h2 className="mt-1 text-2xl font-semibold">Run ledger</h2></div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {STATUS_ORDER.map((item) => <button key={item} onClick={() => setStatus(item)} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition ${status === item ? "border-white/20 bg-white text-zinc-950" : "border-white/10 text-zinc-500 hover:text-zinc-200"}`}>{item === "ALL" ? "All" : item}</button>)}
            </div>
          </div>

          {loading ? <div className="py-16 text-center text-sm text-zinc-600">Loading production run history…</div> : visibleRuns.length ? <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead><tr className="border-b border-white/10 text-xs uppercase tracking-[0.14em] text-zinc-600"><th className="px-3 py-3 font-medium">Requested</th><th className="px-3 py-3 font-medium">Source</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 text-right font-medium">Discovered</th><th className="px-3 py-3 text-right font-medium">Created</th><th className="px-3 py-3 text-right font-medium">Rejected</th><th className="px-3 py-3 font-medium">Outcome</th></tr></thead><tbody>{visibleRuns.map((run) => { const source = sourceMap.get(run.sourceId); return <tr key={run.id} className="border-b border-white/[0.06] last:border-0"><td className="px-3 py-4 text-sm text-zinc-400">{formatDate(run.requestedAt)}</td><td className="px-3 py-4"><p className="font-medium text-zinc-200">{source?.name ?? "Unknown source"}</p><p className="mt-1 text-xs text-zinc-600">{source?.kind ?? "—"}</p></td><td className="px-3 py-4"><span className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${STATUS_TONE[run.status]}`}>{run.status}</span></td><td className="px-3 py-4 text-right text-sm text-zinc-400">{run.discoveredCount}</td><td className="px-3 py-4 text-right text-sm font-medium text-zinc-200">{run.createdCount}</td><td className="px-3 py-4 text-right text-sm text-zinc-500">{run.rejectedCount}</td><td className="max-w-xs px-3 py-4 text-sm text-zinc-500">{run.error ? <span className="text-red-300/80">{run.error}</span> : run.completedAt ? `Completed ${formatDate(run.completedAt)}` : run.startedAt ? `Started ${formatDate(run.startedAt)}` : "Awaiting worker"}</td></tr>; })}</tbody></table></div> : <div className="py-16 text-center"><p className="font-medium text-zinc-300">No discovery runs match this filter</p><p className="mt-2 text-sm text-zinc-600">Request a production-controlled run from Source Controls or the Opportunity Inbox.</p></div>}
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] px-5 py-4 text-xs text-zinc-600"><div className="flex flex-wrap items-center gap-x-5 gap-y-2"><span>Tenant-scoped history</span><span>Provider credentials remain server-side</span><span>No arbitrary scraping or outbound messaging</span><button onClick={() => void refresh()} className="font-semibold text-zinc-300 hover:text-white">Refresh history ↻</button></div></section>
      </div>
    </main>
  );
}

function Metric({ label, value, detail, emphasis = false }: { label: string; value: number; detail: string; emphasis?: boolean }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p><p className="mt-2 text-xs text-zinc-600">{detail}</p></div>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
