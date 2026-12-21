"use client";

import Link from "next/link";
import { aggregateDashboard } from "@/lib/dashboard/metrics.mjs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { listProductionLeads } from "@/lib/leads/api";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/lib/leads/types";
import { getLeadPriority } from "@/lib/leads/scoring";
import { OutreachStudio } from "./outreach-studio";

const statusLabel: Record<LeadStatus, string> = {
  NEW: "New", QUALIFYING: "Qualifying", QUALIFIED: "Qualified", HOT: "Hot", BOOKED: "Booked", CONVERTED: "Converted", LOST: "Lost",
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [status, setStatus] = useState<"ALL" | LeadStatus>("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await listProductionLeads({ status, search });
      setLeads(next);
      setSelected((current) => (current && next.some((lead) => lead.id === current.id) ? current : null));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load leads.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const filtered = useMemo(() => leads, [leads]);
  const counts = useMemo(() => ({
    total: leads.length,
    hot: leads.filter((lead) => lead.status === "HOT").length,
    qualified: leads.filter((lead) => ["QUALIFIED", "HOT", "BOOKED", "CONVERTED"].includes(lead.status)).length,
    booked: leads.filter((lead) => lead.status === "BOOKED" || lead.status === "CONVERTED").length,
    followUpsDue: aggregateDashboard({ leads }).followUpsDueCount,
  }), [leads]);

  async function handleImport(file: File | undefined) {
    if (!file) return;
    setImporting(true);
    setImportMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/leads/import", {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: await file.text(),
        credentials: "include",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to import customer data.");
      const summary = payload.summary;
      setImportMessage(`Imported ${summary.processed} rows · ${summary.created} created · ${summary.updated} updated · ${summary.rejected} rejected.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to import customer data.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-sm font-medium text-cyan-400">ATLAS AI · LEADS</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Lead pipeline</h1><p className="mt-2 text-sm text-zinc-400">Review, filter, inspect, and import customer leads into Atlas.</p></div>
          <Link href="/opportunities" className="w-fit rounded-2xl border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-900">Open opportunities</Link>
        </header>

        <section className="grid gap-3 sm:grid-cols-5">{[["Total leads", counts.total], ["Qualified", counts.qualified], ["Hot leads", counts.hot], ["Booked", counts.booked], ["Follow-ups due", counts.followUpsDue]].map(([label, value]) => <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5"><p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p><p className="mt-2 text-3xl font-semibold">{value}</p></div>)}</section>

        <section className="mt-6 rounded-3xl border border-cyan-400/20 bg-cyan-400/[0.04] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-medium uppercase tracking-wider text-cyan-400">Customer data import</p><h2 className="mt-1 text-lg font-semibold">Bring your existing leads into Atlas</h2><p className="mt-1 text-sm text-zinc-400">CSV only · up to 250 rows / 512 KB · email or phone required for deduplication.</p></div>
            <label className="inline-flex cursor-pointer items-center justify-center rounded-2xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-cyan-300"><input type="file" accept=".csv,text/csv" className="sr-only" disabled={importing} onChange={(event) => { void handleImport(event.target.files?.[0]); event.currentTarget.value = ""; }} />{importing ? "Importing…" : "Import CSV"}</label>
          </div>
          <p className="mt-3 text-xs text-zinc-400">Columns: name, email, phone, source, status, score, service, preferred_time, notes.</p>
          {importMessage ? <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{importMessage}</div> : null}
        </section>

        <section className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
          <div className="flex flex-col gap-3 lg:flex-row"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, contact, or service…" aria-label="Search leads" className="min-w-0 flex-1 rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none placeholder:text-zinc-600 focus:border-cyan-400" /><select value={status} onChange={(event) => setStatus(event.target.value as "ALL" | LeadStatus)} aria-label="Filter by status" className="rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-cyan-400"><option value="ALL">All statuses</option>{LEAD_STATUSES.map((item) => <option key={item} value={item}>{statusLabel[item]}</option>)}</select></div>

          {error ? <div className="mt-5 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}
          {loading ? <div className="py-16 text-center"><p className="font-medium">Loading production leads…</p></div> : filtered.length === 0 ? <div className="py-16 text-center"><p className="font-medium">No leads found</p><p className="mt-2 text-sm text-zinc-400">Convert a qualified opportunity or import customer data to populate this pipeline.</p></div> : <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400"><tr><th className="px-3 py-3">Lead</th><th className="px-3 py-3">Service</th><th className="px-3 py-3">Score</th><th className="px-3 py-3">Priority</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Created</th></tr></thead><tbody>{filtered.map((lead) => <tr key={lead.id} onClick={() => setSelected(lead)} className="cursor-pointer border-b border-zinc-800/70 transition hover:bg-zinc-800/40"><td className="px-3 py-4"><p className="font-medium">{lead.name}</p><p className="mt-1 text-xs text-zinc-400">{lead.contact}</p></td><td className="px-3 py-4 text-zinc-300">{lead.service}</td><td className="px-3 py-4 font-semibold">{lead.score}</td><td className="px-3 py-4 text-zinc-400">{getLeadPriority(lead.score)}</td><td className="px-3 py-4"><span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium">{statusLabel[lead.status]}</span></td><td className="px-3 py-4 text-zinc-400">{new Date(lead.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}
        </section>
      </div>

      {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Lead details" onClick={() => setSelected(null)}><section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-wider text-zinc-400">Lead details</p><h2 className="mt-2 text-2xl font-semibold">{selected.name}</h2></div><button onClick={() => setSelected(null)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-400 hover:text-white">Close</button></div><div className="mt-6 grid gap-4 sm:grid-cols-2">{[["Contact", selected.contact], ["Service / intent", selected.service], ["Preferred time", selected.preferredTime], ["Status", statusLabel[selected.status]], ["Score", String(selected.score)], ["Priority", getLeadPriority(selected.score)]].map(([label, value]) => <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"><p className="text-xs text-zinc-400">{label}</p><p className="mt-1 font-medium">{value}</p></div>)}</div><div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4"><p className="text-xs text-zinc-400">Notes / evidence summary</p><p className="mt-1 text-sm leading-6 text-zinc-300">{selected.notes || "No notes"}</p>{selected.contactRoute ? <p className="mt-2 text-xs text-zinc-400">Contact route: {selected.contactRoute} · {selected.contactability || "UNKNOWN"}</p> : <p className="mt-2 text-xs text-zinc-400">No legitimate contact route discovered yet.</p>}{selected.evidence && selected.evidence.length > 0 ? <p className="mt-1 text-xs text-zinc-400">Evidence items preserved: {selected.evidence.length}</p> : null}</div>
<div className="mt-4 grid gap-3 sm:grid-cols-2">
<label className="text-xs text-zinc-400">Pipeline stage<select value={selected.status} onChange={async (e) => { const r = await fetch(`/api/leads/${selected.id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: e.target.value }) }); if (r.ok) { setSelected({ ...selected, status: e.target.value as LeadStatus }); void refresh(); } else { const p = await r.json().catch(() => ({})); setError(p.error || "Stage update failed."); } }} className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100">{LEAD_STATUSES.map((item) => <option key={item} value={item}>{statusLabel[item]}</option>)}</select></label>
<label className="text-xs text-zinc-400">Follow-up reminder<input type="datetime-local" defaultValue={selected.followUpAt ? selected.followUpAt.slice(0,16) : ""} onChange={async (e) => { await fetch(`/api/leads/${selected.id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ followUpAt: e.target.value ? new Date(e.target.value).toISOString() : null }) }); void refresh(); }} className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100" /></label>
</div>
<OutreachStudio leadId={selected.id} /></section></div>}
    </main>
  );
}
