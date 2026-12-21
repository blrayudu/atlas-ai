"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { listProductionOpportunities, updateProductionOpportunityStatus } from "@/lib/opportunities/api";
import type { Opportunity, OpportunityStatus } from "@/lib/opportunities/types";
import { buildBuyerContactIntelligence } from "@/lib/opportunities/contact-intelligence.mjs";
import type { DiscoveryRun, DiscoverySource } from "@/lib/sources/types";

const FILTERS: Array<{ value: OpportunityStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" }, { value: "DISCOVERED", label: "New" }, { value: "REVIEWED", label: "Reviewed" },
  { value: "CONTACTABLE", label: "Contactable" }, { value: "ENGAGED", label: "Engaged" }, { value: "QUALIFYING", label: "Qualifying" },
  { value: "QUALIFIED", label: "Qualified" }, { value: "HOT", label: "Hot" }, { value: "BOOKED", label: "Booked" },
  { value: "CONVERTED", label: "Converted" }, { value: "LOST", label: "Rejected" },
];

const STATUS_LABELS: Record<OpportunityStatus, string> = {
  DISCOVERED: "Discovered", REVIEWED: "Reviewed", CONTACTABLE: "Contactable", ENGAGED: "Engaged", QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified", HOT: "Hot", BOOKED: "Booked", CONVERTED: "Converted", DUPLICATE: "Duplicate", INVALID: "Invalid",
  LOST: "Rejected", DO_NOT_CONTACT: "Do not contact",
};

const STATUS_TONE: Record<OpportunityStatus, string> = {
  DISCOVERED: "text-sky-300 border-sky-400/20 bg-sky-400/10", REVIEWED: "text-indigo-300 border-indigo-400/20 bg-indigo-400/10",
  CONTACTABLE: "text-emerald-300 border-emerald-400/20 bg-emerald-400/10", ENGAGED: "text-cyan-300 border-cyan-400/20 bg-cyan-400/10",
  QUALIFYING: "text-violet-300 border-violet-400/20 bg-violet-400/10", QUALIFIED: "text-blue-300 border-blue-400/20 bg-blue-400/10",
  HOT: "text-orange-300 border-orange-400/20 bg-orange-400/10", BOOKED: "text-green-300 border-green-400/20 bg-green-400/10",
  CONVERTED: "text-lime-300 border-lime-400/20 bg-lime-400/10", DUPLICATE: "text-zinc-400 border-white/10 bg-white/[0.04]",
  INVALID: "text-red-300 border-red-400/20 bg-red-400/10", LOST: "text-red-300 border-red-400/20 bg-red-400/10",
  DO_NOT_CONTACT: "text-red-300 border-red-400/20 bg-red-400/10",
};

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [sources, setSources] = useState<DiscoverySource[]>([]);
  const [runs, setRuns] = useState<DiscoveryRun[]>([]);
  const [sourceId, setSourceId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OpportunityStatus | "ALL">("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [next, sourceResponse, runResponse] = await Promise.all([
        listProductionOpportunities({ status, search }),
        fetch("/api/sources", { cache: "no-store" }),
        fetch("/api/sources/runs", { cache: "no-store" }),
      ]);
      if (!sourceResponse.ok || !runResponse.ok) throw new Error("Unable to load production discovery controls.");
      const sourceData = await sourceResponse.json();
      const runData = await runResponse.json();
      const readySources = (sourceData.sources ?? []).filter((source: DiscoverySource) => source.enabled && source.status === "READY");
      setOpportunities(next);
      setSources(readySources);
      setRuns(runData.runs ?? []);
      setSourceId((current) => current && readySources.some((source: DiscoverySource) => source.id === current) ? current : readySources[0]?.id ?? "");
      setSelectedId((current) => current && next.some((item) => item.id === current) ? current : next[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load opportunities.");
    } finally { setLoading(false); }
  }, [search, status]);

  useEffect(() => { void refresh(); }, [refresh]);

  const selected = useMemo(() => opportunities.find((opportunity) => opportunity.id === selectedId) ?? null, [opportunities, selectedId]);
  const counts = useMemo(() => ({
    total: opportunities.length,
    hot: opportunities.filter((item) => item.score >= 80).length,
    contactable: opportunities.filter((item) => item.status === "CONTACTABLE").length,
    qualified: opportunities.filter((item) => ["QUALIFIED", "HOT"].includes(item.status)).length,
  }), [opportunities]);
  const latestRun = useMemo(() => runs.filter((run) => run.sourceId === sourceId).sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())[0] ?? null, [runs, sourceId]);

  const updateStatus = async (nextStatus: OpportunityStatus, message: string) => {
    if (!selected) return;
    setBusyAction(nextStatus); setNotice(null); setError(null);
    try {
      const updated = await updateProductionOpportunityStatus(selected.id, nextStatus);
      setOpportunities((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(message);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update opportunity."); }
    finally { setBusyAction(null); }
  };

  const runMoreDiscovery = async () => {
    if (!sourceId) { setError("Enable a ready discovery source in Source Controls before requesting a production run."); return; }
    setBusyAction("DISCOVERY"); setNotice(null); setError(null);
    try {
      const response = await fetch("/api/sources/runs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourceId }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Unable to request discovery run.");
      const run = data.run as DiscoveryRun | undefined;
      setNotice(run?.status === "SUCCEEDED"
        ? ["Discovery complete: ", run.discoveredCount, " candidates found, ", run.createdCount, " opportunities created, ", run.rejectedCount, " filtered or duplicates."].join("")
        : ["Discovery finished with status ", run?.status ?? "unknown", ". ", run?.error ?? ""].join(""));
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Discovery request failed."); }
    finally { setBusyAction(null); }
  };

  const blocked = selected ? ["DUPLICATE", "INVALID", "DO_NOT_CONTACT", "LOST", "CONVERTED"].includes(selected.status) : true;

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100"><div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div><div className="flex items-center gap-3 text-sm text-zinc-500"><Link href="/dashboard" className="transition hover:text-zinc-200">Atlas AI</Link><span>/</span><span>Opportunity Inbox</span></div><h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Opportunities</h1><p className="mt-3 max-w-2xl text-zinc-400">Review the demand Atlas discovers before it enters your lead pipeline.</p></div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center"><select value={sourceId} onChange={(event) => setSourceId(event.target.value)} disabled={busyAction !== null || !sources.length} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-200 outline-none disabled:opacity-40">{!sources.length ? <option value="">No ready sources</option> : sources.map((source) => <option key={source.id} value={source.id}>{source.name}</option>)}</select><button onClick={runMoreDiscovery} disabled={busyAction !== null || !sourceId} className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50">{busyAction === "DISCOVERY" ? "Running…" : "Run discovery →"}</button></div>
      </header>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Opportunities" value={counts.total} detail="Current workspace feed" /><Metric label="High intent" value={counts.hot} detail="Score 80+" emphasis /><Metric label="Contactable" value={counts.contactable} detail="Approved for contact" /><Metric label="Qualified" value={counts.qualified} detail="Qualified or hot" /></section>
      {notice ? <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div> : null}
      {sources.find((source) => source.id === sourceId)?.kind === "MOCK" ? <div className="mt-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] px-4 py-3 text-sm text-amber-200">Demo mode: these are synthetic sample records, not real prospects or verified buying-intent signals.</div> : null}
      {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}
      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-xs text-zinc-500"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span>Discovery runs only when requested; no outreach is sent.</span><span>{sources.length} ready source{sources.length === 1 ? "" : "s"} available.</span><span>{latestRun ? `Latest run: ${latestRun.status}` : "No run requested for this source yet."}</span><Link href="/sources" className="font-semibold text-zinc-300 hover:text-white">Manage sources →</Link></div></section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]"><div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-6"><div className="flex flex-col gap-4"><div><p className="text-sm text-zinc-500">Workspace discovery feed</p><h2 className="mt-1 text-2xl font-semibold">Review queue</h2></div><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, location, service, source…" className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-white/20" /><div className="flex gap-2 overflow-x-auto pb-1">{FILTERS.map((filter) => <button key={filter.value} onClick={() => setStatus(filter.value)} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition ${status === filter.value ? "border-white/20 bg-white text-zinc-950" : "border-white/10 text-zinc-500 hover:text-zinc-200"}`}>{filter.label}</button>)}</div></div>
        {loading ? <div className="py-16 text-center text-sm text-zinc-600">Loading production opportunities…</div> : opportunities.length ? <div className="mt-5 space-y-2">{opportunities.map((opportunity) => <button key={opportunity.id} onClick={() => setSelectedId(opportunity.id)} className={`w-full rounded-2xl border p-4 text-left transition ${selectedId === opportunity.id ? "border-white/20 bg-white/[0.07]" : "border-white/[0.07] bg-black/10 hover:bg-white/[0.04]"}`}><div className="flex items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="truncate font-medium text-zinc-200">{opportunity.name || "Unidentified opportunity"}</span><span className={`rounded-full border px-2 py-0.5 text-[10px] ${STATUS_TONE[opportunity.status]}`}>{STATUS_LABELS[opportunity.status]}</span></div><p className="mt-1 truncate text-xs text-zinc-600">{[opportunity.serviceIntent, opportunity.location, opportunity.source.name].filter(Boolean).join(" · ")}</p></div><span className="shrink-0 text-lg font-semibold text-zinc-100">{opportunity.score}</span></div><p className="mt-3 line-clamp-2 text-sm leading-6 text-zinc-500">{opportunity.summary}</p></button>)}</div> : <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center"><p className="font-medium text-zinc-300">No matching opportunities yet</p><p className="mt-2 text-sm leading-6 text-zinc-600">Nothing here is invented to fill the list. Connect a source, complete your profile so discovery can seed keywords from your offerings, then run discovery — real matches will appear with their source and evidence.</p><div className="mt-4 flex flex-wrap justify-center gap-2"><Link href="/sources" className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-white/[0.05]">Manage sources</Link><Link href="/workspace" className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-white/[0.05]">Complete profile</Link></div></div>}
      </div><OpportunityDetail opportunity={selected} blocked={blocked} busyAction={busyAction} onReview={() => updateStatus("REVIEWED", "Opportunity reviewed.")} onApprove={() => updateStatus("CONTACTABLE", "Opportunity approved for contactability.")} onReject={() => updateStatus("LOST", "Opportunity rejected.")} /></section>
      <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between"><span>Atlas AI · discovery prototype</span><Link href="/dashboard" className="transition hover:text-zinc-300">Back to dashboard</Link></footer>
    </div></main>
  );
}

function BuyerContactPanel({ opportunity }: { opportunity: Opportunity }) {
  const intelligence = buildBuyerContactIntelligence(opportunity);
  return <div className="mt-4">
    {intelligence.channels.length ? <div className="space-y-2">{intelligence.channels.map((channel) => <div key={channel.id} className="flex flex-col gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-xs text-zinc-500">{channel.label}</p><p className="mt-1 break-all text-sm font-medium text-zinc-200">{channel.value}</p><p className="mt-1 text-xs leading-5 text-zinc-600">{channel.provenance}</p></div><a href={channel.href} target={channel.type === "SOURCE_RECORD" || channel.type === "BUYER_WEBSITE" ? "_blank" : undefined} rel={channel.type === "SOURCE_RECORD" || channel.type === "BUYER_WEBSITE" ? "noopener noreferrer" : undefined} className="shrink-0 text-sm font-semibold text-sky-300 transition hover:text-sky-200">{channel.type === "BUYER_WEBSITE" ? "Open buyer website ↗" : channel.type === "SOURCE_RECORD" ? "Open source ↗" : channel.type === "EMAIL" ? "Open email app ↗" : "Open phone app ↗"}</a></div>)}</div> : <div className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-sm text-zinc-500">No direct email or phone details were found in this opportunity record.</div>}
    <p className="mt-3 text-sm leading-6 text-zinc-400">{intelligence.nextStep}</p>
    <p className="mt-2 text-xs leading-5 text-zinc-600">Atlas only displays contact details already present in the source record. It does not search for or guess personal details, verify consent, or send messages. Opening an email/phone app does not send anything.</p>
  </div>;
}

function Metric({ label, value, detail, emphasis = false }: { label: string; value: number; detail: string; emphasis?: boolean }) { return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p><p className="mt-2 text-xs text-zinc-600">{detail}</p></div>; }

function OpportunityDetail({ opportunity, blocked, busyAction, onReview, onApprove, onReject }: { opportunity: Opportunity | null; blocked: boolean; busyAction: string | null; onReview: () => void; onApprove: () => void; onReject: () => void; }) {
  if (!opportunity) return <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-8 lg:min-h-[640px]"><div className="flex h-full min-h-[520px] items-center justify-center text-center"><div><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-500">◎</div><h2 className="mt-5 text-xl font-semibold">Select an opportunity</h2><p className="mt-2 max-w-sm text-sm leading-6 text-zinc-600">Atlas will show the evidence, scoring reasons, source, and owner actions here.</p></div></div></div>;
  const strongestSignals = [...opportunity.signals].sort((a, b) => b.score - a.score).slice(0, 4);
  return <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8"><div className="flex items-start justify-between gap-5 border-b border-white/10 pb-6"><div><p className="text-xs uppercase tracking-[0.18em] text-zinc-600">Opportunity</p><h2 className="mt-2 text-2xl font-semibold">{opportunity.name || "Unidentified opportunity"}</h2><p className="mt-2 text-sm text-zinc-500">{opportunity.source.name} · {STATUS_LABELS[opportunity.status]}</p></div><div className="text-right"><p className="text-xs text-zinc-600">Score</p><p className="mt-1 text-4xl font-semibold">{opportunity.score}</p></div></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2"><Info label="Service intent" value={opportunity.serviceIntent || "Not specified"} /><Info label="Location" value={opportunity.location || "Not specified"} /><Info label="Contactability" value={opportunity.contactability.replaceAll("_", " ").toLowerCase()} /><Info label="Source" value={opportunity.source.name} /></div>
    <section className="mt-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Why Atlas selected it</p><p className="mt-3 text-sm leading-7 text-zinc-400">{opportunity.scoreExplanation}</p></section><section className="mt-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Summary</p><p className="mt-3 text-sm leading-7 text-zinc-400">{opportunity.summary}</p></section><section className="mt-6 rounded-2xl border border-white/10 bg-black/10 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Buyer contact intelligence</p><h3 className="mt-2 text-lg font-semibold text-zinc-200">{opportunity.name || "Buyer not identified"}</h3></div><span className="rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-3 py-1 text-xs text-amber-200">Permission unknown</span></div><BuyerContactPanel opportunity={opportunity} /></section>
    <EvidencePanel opportunity={opportunity} />
    {strongestSignals.length ? <section className="mt-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Strongest signals</p><div className="mt-3 space-y-2">{strongestSignals.map((signal) => <div key={signal.type} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><div className="flex items-center justify-between gap-3"><span className="text-sm font-medium text-zinc-300">{signal.type.replaceAll("_", " ").toLowerCase()}</span><span className="text-sm font-semibold text-zinc-100">{signal.score}</span></div><p className="mt-1 text-xs leading-5 text-zinc-600">{signal.reason}</p></div>)}</div></section> : null}
    <section className="mt-6 border-t border-white/10 pt-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Owner actions</p><div className="mt-4 flex flex-wrap gap-2"><button onClick={onReview} disabled={blocked || opportunity.status !== "DISCOVERED" || busyAction !== null} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-30">{busyAction === "REVIEWED" ? "Saving…" : "Review"}</button><button onClick={onApprove} disabled={blocked || !["DISCOVERED", "REVIEWED"].includes(opportunity.status) || busyAction !== null} className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/[0.14] disabled:cursor-not-allowed disabled:opacity-30">{busyAction === "CONTACTABLE" ? "Saving…" : "Approve"}</button><button onClick={onReject} disabled={blocked || busyAction !== null} className="rounded-xl border border-red-400/20 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-400/[0.06] disabled:cursor-not-allowed disabled:opacity-30">{busyAction === "LOST" ? "Saving…" : "Reject"}</button></div><p className="mt-3 text-xs leading-5 text-zinc-600">Lead conversion remains behind the production lead boundary; this milestone does not create a second client-side lead store.</p></section>
  </div>;
}

function EvidencePanel({ opportunity }: { opportunity: Opportunity }) {
  const items = opportunity.evidence ?? [];
  const sourceUrl = opportunity.sourceUrl;
  const hasSourceEvidence = items.some((item) => item.sourceUrl);
  return <section className="mt-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Evidence &amp; attribution</p>
    <p className="mt-2 text-xs leading-5 text-zinc-600">Source: {opportunity.source.name}. Links below go to the original listing and are followed links, as source attribution terms require.</p>
    {items.length ? <div className="mt-3 space-y-2">{items.map((item) => <div key={item.id} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><p className="text-sm leading-6 text-zinc-400">{item.summary}</p>{item.sourceUrl ? <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block break-all text-sm font-semibold text-sky-300 transition hover:text-sky-200">View original listing on {opportunity.source.name} ↗</a> : null}{item.capturedAt ? <p className="mt-1 text-xs text-zinc-600">Captured {new Date(item.capturedAt).toLocaleString()}</p> : null}</div>)}</div> : <p className="mt-3 text-sm text-zinc-500">No evidence records are attached to this opportunity.</p>}
    {!hasSourceEvidence && sourceUrl ? <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block break-all text-sm font-semibold text-sky-300 transition hover:text-sky-200">View original listing on {opportunity.source.name} ↗</a> : null}
  </section>;
}

function Info({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><p className="text-xs text-zinc-600">{label}</p><p className="mt-2 text-sm font-medium capitalize text-zinc-300">{value}</p></div>; }
