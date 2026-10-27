"use client";

import { useCallback, useEffect, useState } from "react";
import type { DiscoveryRun, DiscoverySource } from "@/lib/sources/types";

export default function SourcesPage() {
  const [sources, setSources] = useState<DiscoverySource[]>([]);
  const [runs, setRuns] = useState<DiscoveryRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [yelpLocation, setYelpLocation] = useState("");
  const [yelpTerm, setYelpTerm] = useState("");
  const [addingYelp, setAddingYelp] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [sourceResponse, runResponse] = await Promise.all([fetch("/api/sources", { cache: "no-store" }), fetch("/api/sources/runs", { cache: "no-store" })]);
      if (!sourceResponse.ok || !runResponse.ok) throw new Error("Unable to load source controls.");
      const sourceData = await sourceResponse.json();
      const runData = await runResponse.json();
      setSources(sourceData.sources ?? []);
      setRuns(runData.runs ?? []);
      setMessage(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load source controls.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  async function addDemoSource() {
    setMessage(null);
    const response = await fetch("/api/sources", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourceKey: "deterministic-demo", name: "Deterministic Demo Discovery", kind: "MOCK", description: "Safe development source for testing the discovery workflow without external providers." }) });
    if (!response.ok) { setMessage("Unable to add the demo source."); return; }
    await refresh();
  }

  async function addYelpSource() {
    if (!yelpLocation.trim() || !yelpTerm.trim()) { setMessage("Enter a Yelp search location and term first."); return; }
    setAddingYelp(true);
    setMessage(null);
    const slug = `${yelpTerm.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${yelpLocation.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 70);
    const response = await fetch("/api/sources", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourceKey: `yelp-${slug}`, name: `Yelp: ${yelpTerm.trim()} · ${yelpLocation.trim()}`, kind: "API", description: "Official Yelp Fusion business search. API credentials remain server-side.", config: { provider: "YELP_FUSION", location: yelpLocation.trim(), term: yelpTerm.trim() } }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) setMessage(data.error ?? "Unable to add Yelp Fusion source.");
    else { setMessage("Yelp Fusion source added disabled by default. Enable it, then request a run."); setYelpLocation(""); setYelpTerm(""); await refresh(); }
    setAddingYelp(false);
  }

  async function toggle(source: DiscoverySource) {
    const response = await fetch("/api/sources", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: source.id, enabled: !source.enabled }) });
    if (!response.ok) { setMessage("Unable to update source."); return; }
    await refresh();
  }

  async function requestRun(sourceId: string) {
    const response = await fetch("/api/sources/runs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourceId }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setMessage(data.error ?? "Unable to request discovery run."); return; }
    setMessage("Discovery run queued. Execution is handled by the controlled worker boundary.");
    await refresh();
  }

  return (
    <main className="min-h-screen bg-[#07080a] px-6 py-10 text-zinc-100 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-white/10 pb-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">Atlas Revenue Engine</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Discovery sources</h1>
          <p className="mt-3 max-w-2xl text-zinc-400">Control where Atlas can discover opportunities. Sources are tenant-scoped, auditable, and disabled by default.</p>
        </header>

        {message && <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-300">{message}</div>}

        <section className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">
            <h2 className="text-xl font-semibold">Official API source</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">Connect a bounded Yelp Fusion business search. Atlas calls only the official Yelp API from the server and never exposes the API key to the browser.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <input value={yelpLocation} onChange={(event) => setYelpLocation(event.target.value)} placeholder="Location · e.g. Hyderabad" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none placeholder:text-zinc-600" />
              <input value={yelpTerm} onChange={(event) => setYelpTerm(event.target.value)} placeholder="Search term · e.g. dentist" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none placeholder:text-zinc-600" />
            </div>
            <button disabled={addingYelp} onClick={() => void addYelpSource()} className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950 disabled:opacity-40">{addingYelp ? "Adding…" : "Add Yelp Fusion source"}</button>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">
            <h2 className="text-xl font-semibold">Safe development source</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">Use the deterministic source to validate the full discovery pipeline without external provider credentials or network calls.</p>
            <button onClick={() => void addDemoSource()} className="mt-5 rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/[0.05]">Add safe demo source</button>
          </div>
        </section>

        <section className="mt-8 grid gap-4 lg:grid-cols-2">
          {loading ? <div className="rounded-2xl border border-white/10 p-6 text-zinc-500">Loading sources…</div> : sources.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-8 text-zinc-500">No discovery sources configured yet.</div> : sources.map((source) => (
            <article key={source.id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">
              <div className="flex items-start justify-between gap-4"><div><p className="text-lg font-semibold">{source.name}</p><p className="mt-1 text-sm text-zinc-500">{source.kind} · {source.status}</p></div><span className={`rounded-full px-3 py-1 text-xs ${source.enabled ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-zinc-500"}`}>{source.enabled ? "Enabled" : "Disabled"}</span></div>
              <p className="mt-5 text-sm leading-6 text-zinc-400">{source.description}</p>
              <div className="mt-6 flex gap-3"><button onClick={() => void toggle(source)} className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/[0.05]">{source.enabled ? "Disable" : "Enable"}</button><button disabled={!source.enabled} onClick={() => void requestRun(source.id)} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-30">Request run</button></div>
            </article>
          ))}
        </section>

        <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.025] p-6">
          <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Recent discovery runs</h2><span className="text-xs text-zinc-600">Latest 20</span></div>
          <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-zinc-600"><tr><th className="pb-3">Requested</th><th className="pb-3">Source</th><th className="pb-3">Status</th><th className="pb-3">Created</th></tr></thead><tbody>{runs.length === 0 ? <tr><td colSpan={4} className="py-6 text-zinc-600">No runs requested yet.</td></tr> : runs.map((run) => <tr key={run.id} className="border-t border-white/5"><td className="py-3 text-zinc-400">{new Date(run.requestedAt).toLocaleString()}</td><td className="py-3 text-zinc-400">{sources.find((source) => source.id === run.sourceId)?.name ?? run.sourceId.slice(0, 8)}</td><td className="py-3 text-zinc-300">{run.status}</td><td className="py-3 text-zinc-400">{run.createdCount}</td></tr>)}</tbody></table></div>
        </section>
      </div>
    </main>
  );
}
