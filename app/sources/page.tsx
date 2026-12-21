"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { DiscoveryRun, DiscoverySource } from "@/lib/sources/types";
import { parseCsvRecords } from "@/lib/sources/csv-parser.mjs";
import { SOURCE_CATALOG, getSourceAvailabilityLabel } from "@/lib/sources/source-catalog.mjs";

export default function SourcesPage() {
  const [sources, setSources] = useState<DiscoverySource[]>([]);
  const [runs, setRuns] = useState<DiscoveryRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [jobKeywords, setJobKeywords] = useState("");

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

  async function addFindTenderSource() {
    setAdding(true);
    setMessage(null);
    try {
      let source = sources.find((item) => item.sourceKey === "uk-find-tender-open-procurement");
      if (!source) {
        const response = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceKey: "uk-find-tender-open-procurement",
            name: "UK Find a Tender · Public Procurement",
            kind: "PUBLIC_WEB",
            description: "Official UK public-sector procurement notices from the Find a Tender OCDS API. B2B procurement only; no contact permission is inferred.",
            config: { provider: "UK_FIND_TENDER", lookbackDays: 7 },
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Unable to connect the UK tender source.");
        source = data.source;
      }
      if (!source || typeof source.id !== "string") throw new Error("The UK tender source response was incomplete.");
      if (!source.enabled) {
        const response = await fetch("/api/sources", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: source.id, enabled: true, status: "READY" }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Source created but could not be enabled.");
      }
      setMessage("UK Find a Tender is connected. Request a run from its source card to fetch recent public tenders. This is a UK B2B source, not consumer demand.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect the UK tender source.");
    } finally {
      setAdding(false);
    }
  }

  async function addTedSource() {
    setAdding(true);
    setMessage(null);
    try {
      let source = sources.find((item) => item.sourceKey === "eu-ted-public-procurement");
      if (!source) {
        const response = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceKey: "eu-ted-public-procurement",
            name: "EU TED · Public Procurement",
            kind: "PUBLIC_WEB",
            description: "Official EU TED published competition notices from its anonymous Search API. B2B procurement only; no contact permission is inferred.",
            config: { provider: "EU_TED", lookbackDays: 7 },
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Unable to connect the EU TED source.");
        source = data.source;
      }
      if (!source || typeof source.id !== "string") throw new Error("The EU TED source response was incomplete.");
      if (!source.enabled) {
        const response = await fetch("/api/sources", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: source.id, enabled: true, status: "READY" }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Source created but could not be enabled.");
      }
      setMessage("EU TED is connected. Request a run from its source card to fetch recent active competition notices. This is EU B2B procurement, not consumer demand.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect the EU TED source.");
    } finally {
      setAdding(false);
    }
  }


  async function addPublicJobSource(sourceKey: string, name: string, provider: string, description: string, doneMessage: string) {
    setAdding(true);
    setMessage(null);
    try {
      let source = sources.find((item) => item.sourceKey === sourceKey);
      if (!source) {
        const response = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceKey, name, kind: "PUBLIC_WEB", description, config: { provider, keywords: jobKeywords.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 10) } }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? `Unable to connect ${name}.`);
        source = data.source;
      }
      if (!source || typeof source.id !== "string") throw new Error(`The ${name} source response was incomplete.`);
      if (!source.enabled) {
        const response = await fetch("/api/sources", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: source.id, enabled: true, status: "READY" }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Source created but could not be enabled.");
      }
      setMessage(doneMessage);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : `Unable to connect ${name}.`);
    } finally {
      setAdding(false);
    }
  }

  const addRemotiveSource = () => addPublicJobSource(
    "remotive-remote-jobs",
    "Remotive · Remote Jobs",
    "REMOTIVE",
    "Remotive public remote-job listings (24h-delayed feed). Attribution and link back to Remotive preserved; apply via the original listing.",
    "Remotive is connected. Request a run from its source card to fetch remote roles. Listings are delayed 24h by Remotive and cached by Atlas.",
  );

  const addRemoteOkSource = () => addPublicJobSource(
    "remote-ok-jobs",
    "Remote OK · Remote Jobs",
    "REMOTE_OK",
    "Remote OK public remote-job listings. Attribution and followed link back to Remote OK preserved; apply via the original listing.",
    "Remote OK is connected. Request a run from its source card to fetch remote roles.",
  );

  async function addCsvSource(file: File | null) {
    if (!file) return;
    setAdding(true);
    setMessage(null);
    try {
      if (!file.name.toLowerCase().endsWith(".csv")) throw new Error("Choose a .csv file.");
      if (file.size > 1024 * 1024) throw new Error("CSV files must be 1 MB or smaller.");
      const records = parseCsvRecords(await file.text());
      if (!records.length) throw new Error("The CSV has no usable rows.");
      if (records.length > 250) throw new Error("Import up to 250 rows at a time.");
      const sourceKey = `csv-${file.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}-${Date.now()}`;
      const response = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceKey,
          name: `CSV import: ${file.name}`,
          kind: "CSV",
          description: `User-provided CSV import with ${records.length} rows. Imported records are not independently verified buying-intent signals.`,
          config: { records },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Unable to import CSV.");
      const enableResponse = await fetch("/api/sources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.source.id, enabled: true, status: "READY" }),
      });
      const enabled = await enableResponse.json().catch(() => ({}));
      if (!enableResponse.ok) throw new Error(enabled.error ?? "CSV imported but could not be enabled.");
      setMessage(`Imported ${records.length} user-provided rows. Run discovery to normalize and score them; no paid API was used.`);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to import CSV.");
    } finally {
      setAdding(false);
    }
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
            <Summary label="Ready" value={enabledReadyCount} detail="enabled discovery sources" />
            <Summary label="Discovery" value={enabledReadyCount > 0 ? "Ready" : "Not enabled"} detail="no run starts automatically" />
          </div>
        </header>

        {message && <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-300" role="status">{message}</div>}

        <section className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl border border-cyan-400/15 bg-cyan-400/[0.035] p-6 sm:p-7">
            <p className="text-sm font-medium text-cyan-200">Import your own enquiry data</p>
            <p className="mt-2 text-sm leading-6 text-zinc-400">Upload a CSV exported from your website forms, CRM, or enquiry register. Atlas processes it with local deterministic rules—no API key, AI subscription, or external provider call.</p>
            <label className="mt-5 block text-sm text-zinc-300">Choose CSV file
              <input type="file" accept=".csv,text/csv" disabled={adding} onChange={(event) => { const file = event.target.files?.[0] ?? null; void addCsvSource(file); event.currentTarget.value = ""; }} className="mt-2 block w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-zinc-950" />
            </label>
            <p className="mt-3 text-xs leading-5 text-zinc-500">Up to 250 rows and 1 MB per file. Required columns: name and at least one of email or phone. Optional: location, serviceIntent, summary. Use headers exactly as shown (case-insensitive).</p>
            <p className="mt-4 text-xs text-cyan-200">{adding ? "Importing and validating…" : "Zero paid APIs · No credentials · No outbound messages"}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
            <p className="text-sm font-medium text-zinc-200">Our zero-cost operating rule</p>
            <div className="mt-4 space-y-3 text-sm text-zinc-400">
              <Guardrail text="No paid API keys or paid API calls are required." />
              <Guardrail text="Imported data stays scoped to the authenticated workspace." />
              <Guardrail text="Scores are rule-based and explainable, not AI-generated." />
              <Guardrail text="Contact details do not imply consent; contactability remains unknown until verified." />
            </div>
            <div className="mt-6 rounded-2xl border border-white/10 bg-black/10 px-4 py-3 text-xs leading-5 text-zinc-600">Atlas will not scrape websites or send messages during this prototype milestone. Imported rows are user-provided records, not independently verified demand.</div>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-cyan-400/15 bg-cyan-400/[0.035] p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-medium text-cyan-200">First live public discovery source · B2B</p>
              <h2 className="mt-2 text-xl font-semibold text-zinc-100">UK government procurement notices</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">Connect the official Find a Tender open-data API. Atlas checks a recent 7-day window, up to 3 pages per run. No key, paid API, or scraping. The source is UK-only; contact permission stays unknown.</p>
              <p className="mt-2 text-xs text-zinc-500">Source data: Find a Tender / Cabinet Office · Open Government Licence v3.0 · Review each original notice before reuse.</p>
            </div>
            <button type="button" disabled={adding || loading} onClick={() => void addFindTenderSource()} className="shrink-0 rounded-xl bg-cyan-200 px-4 py-3 text-sm font-semibold text-zinc-950 disabled:opacity-40">{adding ? "Connecting…" : "Connect UK tender feed"}</button>
          </div>
        </section>

        <section className="mt-4 rounded-3xl border border-cyan-400/15 bg-cyan-400/[0.025] p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-medium text-cyan-200">Second live public discovery source · B2B</p>
              <h2 className="mt-2 text-xl font-semibold text-zinc-100">EU Tenders Electronic Daily (TED)</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">Connect the official TED Search API for active EU competition notices. Atlas checks a recent 7-day publication window, up to 3 pages of 100 notices per run. Anonymous access; no API key, paid API, or scraping.</p>
              <p className="mt-2 text-xs text-zinc-500">Source data: Publications Office of the European Union · review notice-specific terms and third-party content before reuse.</p>
            </div>
            <button type="button" disabled={adding || loading} onClick={() => void addTedSource()} className="shrink-0 rounded-xl border border-cyan-200/30 px-4 py-3 text-sm font-semibold text-cyan-100 disabled:opacity-40">{adding ? "Connecting…" : "Connect EU TED"}</button>
          </div>
        </section>


        <section className="mt-4 rounded-3xl border border-cyan-400/15 bg-cyan-400/[0.025] p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-medium text-cyan-200">Freelancer-relevant discovery · remote roles</p>
              <h2 className="mt-2 text-xl font-semibold text-zinc-100">Remotive &amp; Remote OK remote jobs</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">Connect public remote-job feeds for video, design, development and other specialist roles. No key or scraping; Atlas preserves attribution and links back to each original listing, and caches responses to respect each source&apos;s request guidance. Apply on the source site — no contact permission is inferred.</p>
              <p className="mt-2 text-xs text-zinc-500">Source data: Remotive (24h-delayed feed) and Remote OK · attribution + link back required by both sources.</p>
              <p className="mt-2 text-xs text-zinc-500">Keywords are seeded automatically from your profile offerings and industries. Add your own below only if you want to override them.</p>
              <input value={jobKeywords} onChange={(event) => setJobKeywords(event.target.value)} placeholder="Optional keyword override, comma separated (e.g. video editor, motion graphics)" className="mt-3 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-white/20" />
            </div>
            <div className="flex shrink-0 flex-col gap-2">
              <button type="button" disabled={adding || loading} onClick={() => void addRemotiveSource()} className="rounded-xl border border-cyan-200/30 px-4 py-3 text-sm font-semibold text-cyan-100 disabled:opacity-40">{adding ? "Connecting…" : "Connect Remotive"}</button>
              <button type="button" disabled={adding || loading} onClick={() => void addRemoteOkSource()} className="rounded-xl border border-cyan-200/30 px-4 py-3 text-sm font-semibold text-cyan-100 disabled:opacity-40">{adding ? "Connecting…" : "Connect Remote OK"}</button>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-cyan-200">Coverage status · global roadmap</p>
              <h2 className="mt-2 text-xl font-semibold text-zinc-100">Where Atlas can discover opportunities</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">The global target includes both businesses and consumers. This catalog separates active integrations from verified candidates and sources that are not connected yet.</p>
            </div>
            <span className="text-xs text-zinc-500">No source is enabled automatically</span>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {SOURCE_CATALOG.map((source) => (
              <article key={source.id} className="rounded-2xl border border-white/10 bg-black/10 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-medium text-zinc-200">{source.name}</h3>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] ${source.availability === "CONNECTED_SOURCE" || source.availability === "AVAILABLE" ? "bg-emerald-400/10 text-emerald-300" : source.availability === "ELIGIBLE_NOT_CONNECTED" ? "bg-amber-400/10 text-amber-200" : "bg-white/5 text-zinc-500"}`}>{getSourceAvailabilityLabel(source.availability)}</span>
                </div>
                <p className="mt-2 text-sm leading-5 text-zinc-400">{source.description}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-zinc-500">
                  <span>{source.category}</span><span>·</span><span>{source.regions.join(", ")}</span><span>·</span><span>{source.audiences.join(" + ")}</span>
                </div>
                <p className="mt-3 text-xs leading-5 text-zinc-500">{source.access}. {source.contactPolicy}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-zinc-600">Current external discovery: UK B2B public procurement only. EU TED is a verified no-key candidate, not yet connected. External consumer-demand discovery is not live; consumer records currently come only from workspace-provided data.</p>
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


