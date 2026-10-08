"use client";

import { useEffect, useMemo, useState } from "react";
import { getLeads } from "@/lib/leads/repository";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/lib/leads/types";
import { getLeadPriority } from "@/lib/leads/scoring";

const statusLabel: Record<LeadStatus, string> = {
  NEW: "New",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  HOT: "Hot",
  BOOKED: "Booked",
  CONVERTED: "Converted",
  LOST: "Lost",
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [status, setStatus] = useState<"ALL" | LeadStatus>("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Lead | null>(null);

  useEffect(() => {
    const load = () => setLeads(getLeads());
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStatus = status === "ALL" || lead.status === status;
      const matchesSearch = !query || [lead.name, lead.contact, lead.service].some((value) => value.toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [leads, search, status]);

  const counts = useMemo(() => ({
    total: leads.length,
    hot: leads.filter((lead) => lead.status === "HOT").length,
    qualified: leads.filter((lead) => ["QUALIFIED", "HOT", "BOOKED", "CONVERTED"].includes(lead.status)).length,
    booked: leads.filter((lead) => lead.status === "BOOKED" || lead.status === "CONVERTED").length,
  }), [leads]);

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-cyan-400">ATLAS AI · LEADS</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Lead pipeline</h1>
            <p className="mt-2 text-sm text-zinc-400">Review, filter, and inspect every lead captured by Atlas.</p>
          </div>
          <a href="/demo" className="w-fit rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Open receptionist</a>
        </header>

        <section className="grid gap-3 sm:grid-cols-4">
          {[
            ["Total leads", counts.total],
            ["Qualified", counts.qualified],
            ["Hot leads", counts.hot],
            ["Booked", counts.booked],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
              <p className="text-xs uppercase tracking-wider text-zinc-500">{label}</p>
              <p className="mt-2 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </section>

        <section className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
          <div className="flex flex-col gap-3 lg:flex-row">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, contact, or service…" aria-label="Search leads" className="min-w-0 flex-1 rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none placeholder:text-zinc-600 focus:border-cyan-400" />
            <select value={status} onChange={(event) => setStatus(event.target.value as "ALL" | LeadStatus)} aria-label="Filter by status" className="rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none focus:border-cyan-400">
              <option value="ALL">All statuses</option>
              {LEAD_STATUSES.map((item) => <option key={item} value={item}>{statusLabel[item]}</option>)}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-medium">No leads found</p>
              <p className="mt-2 text-sm text-zinc-500">Run the receptionist demo and capture a qualified lead to populate this pipeline.</p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-500">
                  <tr><th className="px-3 py-3">Lead</th><th className="px-3 py-3">Service</th><th className="px-3 py-3">Score</th><th className="px-3 py-3">Priority</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Created</th></tr>
                </thead>
                <tbody>
                  {filtered.map((lead) => (
                    <tr key={lead.id} onClick={() => setSelected(lead)} className="cursor-pointer border-b border-zinc-800/70 transition hover:bg-zinc-800/40">
                      <td className="px-3 py-4"><p className="font-medium">{lead.name}</p><p className="mt-1 text-xs text-zinc-500">{lead.contact}</p></td>
                      <td className="px-3 py-4 text-zinc-300">{lead.service}</td>
                      <td className="px-3 py-4 font-semibold">{lead.score}</td>
                      <td className="px-3 py-4 text-zinc-400">{getLeadPriority(lead.score)}</td>
                      <td className="px-3 py-4"><span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium">{statusLabel[lead.status]}</span></td>
                      <td className="px-3 py-4 text-zinc-500">{new Date(lead.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Lead details" onClick={() => setSelected(null)}>
          <section className="w-full max-w-lg rounded-3xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-wider text-zinc-500">Lead details</p><h2 className="mt-2 text-2xl font-semibold">{selected.name}</h2></div><button onClick={() => setSelected(null)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-400 hover:text-white">Close</button></div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[["Contact", selected.contact], ["Service / intent", selected.service], ["Preferred time", selected.preferredTime], ["Status", statusLabel[selected.status]], ["Score", String(selected.score)], ["Priority", getLeadPriority(selected.score)]].map(([label, value]) => <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"><p className="text-xs text-zinc-500">{label}</p><p className="mt-1 font-medium">{value}</p></div>)}
            </div>
            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4"><p className="text-xs text-zinc-500">Notes</p><p className="mt-1 text-sm leading-6 text-zinc-300">{selected.notes || "No notes"}</p></div>
          </section>
        </div>
      )}
    </main>
  );
}
