"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { DiscoveryRun, DiscoverySource } from "@/lib/sources/types";

export default function SourcesPage() {
  const [sources, setSources] = useState<DiscoverySource[]>([]);
  const [runs, setRuns] = useState<DiscoveryRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [term, setTerm] = useState("");
  const [provider, setProvider] = useState<"YELP_FUSION" | "GOOGLE_PLACES">("YELP_FUSION");
  const [regionCode, setRegionCode] = useState("IN");
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [sourceResponse, runResponse] = await Promise.all([
        fetch("/api/sources", { cache: "no-store" }),
        fetch("/api/sources/runs", { cache: "no-store" }),
      ]);
      if (!sourceResponse.ok || !runResponse.ok) throw new Error("Unable to load source connections.");
      const sourceData = await sourceResponse.json();
      const runData = await runResponse.json();
      setSources(sourceData.sources ?? []);
      setRuns(runData.runs ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load source connections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  async function addDemoSource() {
    setAdding(true);
    setMessage(null);
    try {
      let source = sources.find((item) => item.sourceKey === "deterministic-demo");
      if (!source) {
        const response = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceKey: "deterministic-demo",
            name: "Deterministic Demo Discovery",
            kind: "MOCK",
            description: "Synthetic sample records for testing Atlas discovery. These are not real people, enquiries, or verified buying intent.",
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Unable to add the demo source.");
        source = data.source;
      }
      if (!source || typeof source.id !== "string") throw new Error("The demo source response was incomplete.");

      const enableResponse = await fetch("/api/sources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: source.id, enabled: true, status: "READY" }),
      });
      const enableData = await enableResponse.json().catch(() => ({}));
      if (!enableResponse.ok) throw new Error(enableData.error ?? "Unable to enable the demo source.");

      setMessage("Demo source is ready. Run discovery to create clearly labelled synthetic opportunities; no real people or contact details are used.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to add the demo source.");
    } finally {
      setAdding(false);
    }
  }

  async function addApiSource() {
    if (!location.trim() || !term.trim()) {
      setMessage(`Enter a ${provider === "YELP_FUSION" ? "search" : "Google Places"} location and term first.`);
      return;
    }
    setAdding(true);
    setMessage(null);
    const slug = `${provider.toLowerCase()}-${term.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${location.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 70);
    const config = provider === "GOOGLE_PLACES"
      ? { provider, location: location.trim(), term: term.trim(), regionCode: regionCode.trim().toUpperCase() }
      : { provider, location: location.trim(), term: term.trim() };
    const response = await fetch("/api/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceKey: slug,
        name: `${provider === "GOOGLE_PLACES" ? "Google Places" : "Yelp"}: ${term.trim()} · ${location.trim()}`,
        kind: "API",
        description: provider === "GOOGLE_PLACES"
          ? "Official Google Places Text Search. API credentials remain server-side."
          : "Official Yelp Fusion business search. API credentials remain server-side.",
        config,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) setMessage(data.error ?? "Unable to add source.");
    else {
      setMessage(`${provider === "GOOGLE_PLACES" ? "Google Places" : "Yelp Fusion"} connection added disabled by default. Review the guardrails, then enable it.`);
      setLocation("");
      setTerm("");
      await refresh();
    }
    setAdding(false);
  }

  async function patchSource(sourceId: string, patch: Record<string, unknown>) {
    const response = await fetch("/api/sources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sourceId, ...patch }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMessage(data.error ?? "Unable to update source.");
      return;
    }
    await refresh();
  }

  async function requestRun(sourceId: string) {
    setMessage(null);
    const response = await fetch("/api/sources/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMessage(data.error ?? "Unable to complete discovery run.");
      await refresh();
      return;
    }
    const run = data.run as DiscoveryRun | undefined;
    setMessage(run?.status === "SUCCEEDED"
      ? ["Discovery complete: ", run.discoveredCount, " candidates found, ", run.createdCount, " opportunities created, ", run.rejectedCount, " filtered or duplicates."].join("")
      : ["Discovery finished with status ", run?.status ?? "unknown", ". ", run?.error ?? ""].join(""));
    await refresh();
  }

  const enabledReadyCount = sources.filter((source) => source.enabled && source.status === "READY").length;
  const configuredCount = sources.length;

  return (
    <main className="min-h-screen bg-[#07080a] px-5 py-8 text-zinc-100 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-white/10 pb-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-400">Atlas AI · setup · step 2</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Connect your revenue sources</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400">Choose approved discovery sources that Atlas can use for your workspace. Connections are tenant-scoped, disabled by default, quality-gated, rate-limited, and auditable.</p>
            </div>
            <Link href="/onboarding" className="text-sm text-zinc-500 hover:text-zinc-200">← Onboarding</Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Summary label="Connections" value={configuredCount} detail="configured for this workspace" />
            <Summary label="Ready" value={enabledReadyCount} detail="enabled production sources" />
            <Summary label="Discovery" value={enabledReadyCount > 0 ? "Ready" : "Not enabled"} detail="no run starts automatically" />
          </div>
        </header>

        {message && <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-300" role="status">{message}</div>}

        <section className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl border border-cyan-400/15 bg-cyan-400/[0.035] p-6 sm:p-7">
            <p className="text-sm font-medium text-cyan-200">Add an approved API connection</p>
            <p className="mt-2 text-sm leading-6 text-zinc-400">Atlas uses official provider APIs from the server. Provider credentials are never entered into this browser form or exposed to the client.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => setProvider("YELP_FUSION")} className={`rounded-lg px-3 py-2 text-sm ${provider === "YELP_FUSION" ? "bg-white text-zinc-950" : "border border-white/10 text-zinc-400"}`}>Yelp Fusion</button>
              <button type="button" onClick={() => setProvider("GOOGLE_PLACES")} className={`rounded-lg px-3 py-2 text-sm ${provider === "GOOGLE_PLACES" ? "bg-white text-zinc-950" : "border border-white/10 text-zinc-400"}`}>Google Places</button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location · e.g. Hyderabad" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none placeholder:text-zinc-600" />
              <input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search term · e.g. dentist" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none placeholder:text-zinc-600" />
            </div>
            {provider === "GOOGLE_PLACES" && <input value={regionCode} onChange={(event) => setRegionCode(event.target.value)} maxLength={2} placeholder="Region code · IN" className="mt-3 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm uppercase outline-none placeholder:text-zinc-600" />}
            <p className="mt-3 text-xs text-zinc-600">Default guardrails: one run per hour, 24 runs per day, minimum opportunity score 40. Connections are created disabled.</p>
            <button disabled={adding} onClick={() => void addApiSource()} className="mt-4 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 disabled:opacity-40">{adding ? "Adding…" : `Add ${provider === "GOOGLE_PLACES" ? "Google Places" : "Yelp Fusion"} connection`}</button>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
            <p className="text-sm font-medium text-zinc-200">Before you enable discovery</p>
            <div className="mt-4 space-y-3 text-sm text-zinc-400">
              <Guardrail text="Use only sources you are authorized to use." />
              <Guardrail text="Review location and search terms before enabling." />
              <Guardrail text="Keep identity and evidence checks enabled unless your policy permits otherwise." />
              <Guardrail text="Atlas will not bypass authentication, CAPTCHAs, access controls, or platform restrictions." />
            </div>
            <div className="mt-6 rounded-2xl border border-white/10 bg-black/10 px-4 py-3 text-xs leading-5 text-zinc-600">Source credentials are infrastructure configuration. This setup surface only stores bounded source configuration such as provider, location, term, and region.</div>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-semibold">Your connections</h2><p className="mt-1 text-sm text-zinc-500">Enable a connection explicitly before requesting discovery.</p></div><button type="button" disabled={adding || loading} onClick={() => void addDemoSource()} className="rounded-xl border border-cyan-400/20 px-4 py-2.5 text-sm font-medium text-cyan-200 disabled:opacity-40">{adding ? "Adding…" : "Add demo source"}</button></div>
          {loading ? <div className="rounded-2xl border border-white/10 p-6 text-zinc-500">Loading connections…</div> : sources.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-8 text-zinc-500">No sources configured yet. Add the demo source or an approved API connection above.</div> : <div className="grid gap-4 lg:grid-cols-2">{sources.map((source) => <SourceCard key={source.id} source={source} patchSource={patchSource} requestRun={requestRun} />)}</div>}
        </section>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.025] p-6">
          <div className="flex items-center justify-between"><div><h2 className="text-xl font-semibold">Recent discovery runs</h2><p className="mt-1 text-sm text-zinc-500">Discovery runs execute when requested. Demo records are synthetic and clearly identified.</p></div><span className="text-xs text-zinc-600">Latest 20</span></div>
          <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-zinc-600"><tr><th className="pb-3">Requested</th><th className="pb-3">Source</th><th className="pb-3">Status</th><th className="pb-3">Accepted</th><th className="pb-3">Rejected</th></tr></thead><tbody>{runs.length === 0 ? <tr><td colSpan={5} className="py-6 text-zinc-600">No runs requested yet.</td></tr> : runs.map((run) => <tr key={run.id} className="border-t border-white/5"><td className="py-3 text-zinc-400">{new Date(run.requestedAt).toLocaleString()}</td><td className="py-3 text-zinc-400">{sources.find((source) => source.id === run.sourceId)?.name ?? run.sourceId.slice(0, 8)}</td><td className="py-3 text-zinc-300">{run.status}</td><td className="py-3 text-zinc-400">{run.createdCount}</td><td className="py-3 text-zinc-500">{run.rejectedCount}</td></tr>)}</tbody></table></div>
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between"><span>Atlas AI · source connection setup</span><div className="flex gap-4"><Link href="/workspace" className="hover:text-zinc-300">Workspace</Link><Link href="/dashboard" className="hover:text-zinc-300">Command center</Link></div></footer>
      </div>
    </main>
  );
}

function Summary({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3"><p className="text-xs text-zinc-600">{label}</p><p className="mt-1 text-lg font-semibold text-zinc-200">{value}</p><p className="mt-1 text-xs text-zinc-600">{detail}</p></div>;
}

function Guardrail({ text }: { text: string }) {
  return <div className="flex gap-3"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" /><span>{text}</span></div>;
}

function SourceCard({ source, patchSource, requestRun }: { source: DiscoverySource; patchSource: (sourceId: string, patch: Record<string, unknown>) => Promise<void>; requestRun: (sourceId: string) => Promise<void> }) {
  return <article className="rounded-3xl border border-white/10 bg-white/[0.025] p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-lg font-semibold">{source.name}</p><p className="mt-1 text-sm text-zinc-500">{source.kind} · {source.status}</p></div><span className={`rounded-full px-3 py-1 text-xs ${source.status === "ERROR" ? "bg-red-400/10 text-red-300" : source.enabled ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-zinc-500"}`}>{source.status === "ERROR" ? "Needs review" : source.enabled ? "Enabled" : "Disabled"}</span></div><p className="mt-5 text-sm leading-6 text-zinc-400">{source.description}</p><div className="mt-5 grid gap-2 text-xs text-zinc-500 sm:grid-cols-3"><span>Cooldown: {Math.round(source.minIntervalSeconds / 60)}m</span><span>Daily limit: {source.dailyRunLimit}</span><span>Min score: {source.minOpportunityScore}</span></div><div className="mt-2 grid gap-2 text-xs text-zinc-500 sm:grid-cols-3"><span>Identity: {source.requireIdentity ? "Required" : "Optional"}</span><span>Evidence: {source.requireEvidence ? "Required" : "Optional"}</span><span>Failures: {source.consecutiveFailures}</span></div>{source.lastError && <p className="mt-3 rounded-lg bg-red-400/5 px-3 py-2 text-xs text-red-300">Last error: {source.lastError}</p>}<div className="mt-5 flex flex-wrap gap-3"><button onClick={() => void patchSource(source.id, { enabled: !source.enabled })} className="rounded-lg border border-white/10 px-3 py-2 text-sm">{source.enabled ? "Disable" : "Enable"}</button><button disabled={!source.enabled || source.status !== "READY"} onClick={() => void requestRun(source.id)} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-30">Request run</button>{source.status === "ERROR" && <button onClick={() => void patchSource(source.id, { status: "READY" })} className="rounded-lg border border-red-400/20 px-3 py-2 text-sm text-red-300">Reset health</button>}</div><div className="mt-5 grid gap-3 sm:grid-cols-3"><label className="text-xs text-zinc-500">Min score<input type="number" min={0} max={100} value={source.minOpportunityScore} onChange={(event) => void patchSource(source.id, { minOpportunityScore: Number(event.target.value) })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2 py-2 text-sm text-zinc-200" /></label><label className="flex items-end gap-2 text-xs text-zinc-500"><input type="checkbox" checked={source.requireIdentity} onChange={(event) => void patchSource(source.id, { requireIdentity: event.target.checked })} /> Require identity</label><label className="flex items-end gap-2 text-xs text-zinc-500"><input type="checkbox" checked={source.requireEvidence} onChange={(event) => void patchSource(source.id, { requireEvidence: event.target.checked })} /> Require evidence</label></div></article>;
}
