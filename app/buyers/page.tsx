"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
type Entry = { id: string; name: string; niche: string; profile_url: string | null; platform: string;
  channel_id: string | null; contact_route: string | null; notes: string; score: number;
  last_signal: { label?: string; reasons?: string[]; evidence?: { title: string; url: string }[]; disclaimer?: string };
  last_checked_at: string | null; converted_lead_id: string | null };
const input = "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400";
export default function BuyersPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState("");
  const [form, setForm] = useState({ name: "", niche: "", profileUrl: "", contactRoute: "", notes: "" });
  const load = useCallback(async () => {
    const r = await fetch("/api/buyers", { cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setEntries(d.entries || []);
    else setMsg(r.status === 401 ? "Sign in to use the buyer watchlist." : d.error || "Watchlist unavailable.");
  }, []);
  useEffect(() => {
    // Initial tenant-scoped fetch on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  const add = async (e: React.FormEvent) => { e.preventDefault(); setBusy("add");
    const r = await fetch("/api/buyers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json().catch(() => ({})); setBusy("");
    if (r.ok) { setForm({ name: "", niche: "", profileUrl: "", contactRoute: "", notes: "" }); setMsg("Added to watchlist."); load(); }
    else setMsg(d.error || "Could not add entry."); };
  const act = async (id: string, action: "check" | "convert") => { setBusy(id + action);
    const r = await fetch(`/api/buyers/${id}/${action}`, { method: "POST" });
    const d = await r.json().catch(() => ({})); setBusy("");
    setMsg(r.ok ? (action === "check" ? `Signal score: ${d.signal?.score} (${d.signal?.label})` : "Lead created with an outreach draft — review it in Leads before sending anything.")
      : d.error || "Action failed."); load(); };
  const remove = async (id: string) => { await fetch(`/api/buyers/${id}`, { method: "DELETE" }); load(); };
  return (<main className="mx-auto max-w-5xl px-4 py-10 text-zinc-100">
    <Link href="/dashboard" className="text-sm text-zinc-400 hover:text-white">← Command center</Link>
    <h1 className="mt-4 text-3xl font-semibold">Buyer watchlist</h1>
    <p className="mt-2 max-w-2xl text-sm text-zinc-400">Find buyers, not jobs. Add artists/creators you want as clients.
      For YouTube channels, Atlas reads the public RSS feed (no scraping, no API key) and scores upload signals —
      activity, cadence, lyric/release content. Signals are inferences from public titles/dates, never confirmed needs or invented contacts.</p>
    {msg && <p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">{msg}</p>}
    <form onSubmit={add} className="mt-6 grid gap-3 rounded-2xl border border-white/10 p-5 sm:grid-cols-2">
      <label className="text-sm">Name<input required className={input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Artist / creator name" /></label>
      <label className="text-sm">Niche<input className={input} value={form.niche} onChange={e => setForm({ ...form, niche: e.target.value })} placeholder="Lyrical videos, reels…" /></label>
      <label className="text-sm sm:col-span-2">Public profile / channel URL<input className={input} value={form.profileUrl} onChange={e => setForm({ ...form, profileUrl: e.target.value })} placeholder="https://www.youtube.com/channel/UC…" /></label>
      <label className="text-sm">Public contact route (optional, supplied by you)<input className={input} value={form.contactRoute} onChange={e => setForm({ ...form, contactRoute: e.target.value })} placeholder="Business email / contact page" /></label>
      <label className="text-sm">Notes<input className={input} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
      <button disabled={busy === "add"} className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 disabled:opacity-50 sm:col-span-2">Add to watchlist</button>
    </form>
    <section aria-label="Watchlist entries" className="mt-8 space-y-4">
      {entries.length === 0 && <p className="text-sm text-zinc-400">No buyers yet. Add your first artist/creator above — nothing here is invented to fill the list.</p>}
      {entries.map(en => (<article key={en.id} className="rounded-2xl border border-white/10 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-semibold">{en.name}</h2>
            <p className="text-sm text-zinc-400">{en.niche || en.platform}{en.profile_url && <> · <a className="underline" href={en.profile_url} target="_blank" rel="noopener noreferrer">Profile ↗</a></>}</p></div>
          <span className="rounded-full border border-white/10 px-3 py-1 text-sm">Score {en.score}{en.last_signal?.label ? ` · ${en.last_signal.label}` : ""}</span>
        </div>
        {(en.last_signal?.reasons || []).length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-300">
          {en.last_signal.reasons!.map((r, i) => <li key={i}>{r}</li>)}</ul>}
        {(en.last_signal?.evidence || []).map((ev, i) => <p key={i} className="mt-1 text-sm">
          <a className="text-cyan-300 underline" href={ev.url} target="_blank" rel="noopener noreferrer">{ev.title} ↗</a></p>)}
        {en.last_signal?.disclaimer && <p className="mt-2 text-xs text-zinc-500">{en.last_signal.disclaimer}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button disabled={busy === en.id + "check"} onClick={() => act(en.id, "check")} className="rounded-xl border border-white/10 px-3 py-2 text-sm disabled:opacity-50">Check public signals</button>
          <button disabled={busy === en.id + "convert"} onClick={() => act(en.id, "convert")} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-zinc-950 disabled:opacity-50">{en.converted_lead_id ? "Lead created — refresh draft" : "Convert to lead + draft"}</button>
          <button onClick={() => remove(en.id)} className="rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-400">Remove</button>
        </div></article>))}
    </section></main>);
}
