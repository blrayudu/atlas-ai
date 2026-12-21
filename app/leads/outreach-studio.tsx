"use client";
import { useCallback, useEffect, useState } from "react";
type Draft = { id: string; tone: string; channel: string; subject: string; body: string; status: string };
export function OutreachStudio({ leadId }: { leadId: string }) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [tone, setTone] = useState("PROFESSIONAL");
  const [active, setActive] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch(`/api/leads/${leadId}/outreach`, { credentials: "include" });
    const p = await r.json().catch(() => ({}));
    if (r.ok) { setDrafts(p.drafts ?? []); setActive((a) => a ?? p.drafts?.[0] ?? null); }
    else setMessage(p.error || "Outreach unavailable.");
  }, [leadId]);
  useEffect(() => { const t = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(t); }, [load]);
  async function generate() {
    setBusy(true); setMessage("");
    const r = await fetch(`/api/leads/${leadId}/outreach`, { method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tone }) });
    const p = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setActive(p.draft); setDrafts((d) => [p.draft, ...d]); setMessage("Draft generated from your profile and the opportunity evidence. Review before use — Atlas never sends it."); }
    else setMessage(p.error || "Could not generate draft.");
  }
  async function patch(action: string, extra: Record<string, unknown> = {}) {
    if (!active) return;
    const r = await fetch(`/api/outreach/${active.id}`, { method: "PATCH", credentials: "include",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...extra }) });
    const p = await r.json().catch(() => ({}));
    if (r.ok) { setActive(p.draft); setMessage(action === "approve" ? "Approved. Copy it and send it yourself — Atlas does not auto-send." : "Saved."); }
    else setMessage(p.error || "Update failed.");
  }
  return (
    <div className="mt-4 rounded-2xl border border-cyan-400/20 bg-zinc-950 p-4">
      <p className="text-xs uppercase tracking-wider text-cyan-400">Outreach studio</p>
      <p className="mt-1 text-xs text-zinc-500">Deterministic draft from your profile + opportunity evidence. No invented facts. You approve, copy and send.</p>
      <div className="mt-3 flex gap-2">
        <select value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone" className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">
          <option value="PROFESSIONAL">Professional</option><option value="FRIENDLY">Friendly</option><option value="DIRECT">Direct</option>
        </select>
        <button onClick={generate} disabled={busy} className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 disabled:opacity-50">{busy ? "Generating…" : "Generate draft"}</button>
        {drafts.length > 1 && <select aria-label="Saved drafts" className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" onChange={(e) => setActive(drafts.find((d) => d.id === e.target.value) ?? null)}>{drafts.map((d) => <option key={d.id} value={d.id}>{d.tone} · {d.status}</option>)}</select>}
      </div>
      {active && <>
        <input value={active.subject} onChange={(e) => setActive({ ...active, subject: e.target.value })} aria-label="Subject" className="mt-3 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" />
        <textarea value={active.body} onChange={(e) => setActive({ ...active, body: e.target.value })} rows={10} aria-label="Draft body" className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm leading-6" />
        <p className="mt-1 text-xs text-zinc-500">Status: {active.status}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={() => patch("save", { body: active.body, subject: active.subject })} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm">Save edits</button>
          <button onClick={() => patch("approve", { body: active.body, subject: active.subject })} className="rounded-xl bg-emerald-400 px-3 py-2 text-sm font-semibold text-zinc-950">Approve</button>
          <button onClick={() => { void navigator.clipboard?.writeText(`${active.subject}\n\n${active.body}`); setMessage("Copied. Paste it into your email/message app to send."); }} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm">Copy</button>
          <button onClick={() => patch("archive")} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-400">Archive</button>
        </div>
      </>}
      {message && <p className="mt-3 text-xs text-zinc-400" role="status">{message}</p>}
    </div>
  );
}
