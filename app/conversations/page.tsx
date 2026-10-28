"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type ProductionMessage = {
  id: string;
  sender: string;
  message: string;
  timestamp: string;
};

type ProductionConversation = {
  id: string;
  lead_id: string | null;
  channel: string;
  status: "OPEN" | "QUALIFIED" | "BOOKED" | "CLOSED";
  started_at: string;
  ended_at: string | null;
  messages: ProductionMessage[];
};

function formatTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unknown";
  return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<ProductionConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      const response = await fetch("/api/conversations", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Unable to load conversations.");
      const items = (payload.conversations ?? []) as ProductionConversation[];
      setConversations(items);
      setSelectedId((current) => current ?? items[0]?.id ?? null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) =>
      [conversation.id, conversation.lead_id ?? "", conversation.channel, conversation.status, ...conversation.messages.map((message) => message.message)]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [conversations, search]);

  const selected = filtered.find((conversation) => conversation.id === selectedId) ?? filtered[0];

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-cyan-400">ATLAS AI · CONVERSATIONS</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Production conversation inbox</h1>
            <p className="mt-2 text-sm text-zinc-400">Review tenant-scoped conversations and their linked lead context.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void refresh()} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 hover:border-zinc-500">Refresh</button>
            <Link href="/dashboard" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Dashboard</Link>
          </div>
        </header>

        {error ? <div className="mb-5 rounded-2xl border border-red-400/20 bg-red-400/[0.05] px-4 py-3 text-sm text-red-300">{error}</div> : null}

        <div className="grid min-h-[680px] overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/70 lg:grid-cols-[360px_1fr]">
          <section className="border-b border-zinc-800 lg:border-b-0 lg:border-r">
            <div className="border-b border-zinc-800 p-4">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none placeholder:text-zinc-600 focus:border-cyan-400" />
              <p className="mt-3 text-xs text-zinc-500">{loading ? "Loading…" : `${filtered.length} conversation${filtered.length === 1 ? "" : "s"}`}</p>
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              {filtered.map((conversation) => {
                const last = conversation.messages.at(-1);
                const active = selected?.id === conversation.id;
                return (
                  <button key={conversation.id} onClick={() => setSelectedId(conversation.id)} className={`w-full border-b border-zinc-800 p-4 text-left transition ${active ? "bg-zinc-800/70" : "hover:bg-zinc-800/40"}`}>
                    <div className="flex items-start justify-between gap-3"><p className="truncate text-sm font-medium">{conversation.lead_id ? `Lead ${conversation.lead_id.slice(0, 8)}` : "Unlinked conversation"}</p><span className="shrink-0 text-[11px] text-zinc-500">{formatTime(conversation.started_at)}</span></div>
                    <p className="mt-1 truncate text-xs text-zinc-500">{conversation.channel}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-zinc-400">{last?.message || "No messages yet"}</p>
                    <span className="mt-2 inline-flex rounded-full bg-zinc-800 px-2 py-1 text-[10px] font-medium text-zinc-400">{conversation.status}</span>
                  </button>
                );
              })}
              {!loading && !filtered.length && <div className="p-6 text-sm text-zinc-500">No production conversations yet.</div>}
            </div>
          </section>

          <section className="flex min-h-[680px] flex-col">
            {selected ? (
              <>
                <div className="border-b border-zinc-800 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{selected.lead_id ? `Lead ${selected.lead_id.slice(0, 8)}` : "Unlinked conversation"}</p><p className="mt-1 text-xs text-zinc-500">{selected.channel} · started {formatTime(selected.started_at)}</p></div><span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">{selected.status}</span></div>{selected.lead_id && <p className="mt-3 text-xs text-emerald-400">Linked lead: {selected.lead_id}</p>}</div>
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {selected.messages.map((message) => {
                    const userMessage = message.sender === "USER" || message.sender === "user";
                    return <div key={message.id} className={userMessage ? "flex justify-end" : "flex justify-start"}><div className={userMessage ? "max-w-[78%] rounded-2xl rounded-br-md bg-cyan-500 px-4 py-3 text-sm text-zinc-950" : "max-w-[78%] rounded-2xl rounded-bl-md border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm leading-6 text-zinc-200"}><p>{message.message}</p><p className={userMessage ? "mt-2 text-[10px] text-zinc-800/70" : "mt-2 text-[10px] text-zinc-600"}>{formatTime(message.timestamp)}</p></div></div>;
                  })}
                  {!selected.messages.length && <p className="text-sm text-zinc-600">No messages recorded yet.</p>}
                </div>
                <div className="border-t border-zinc-800 p-4 text-xs text-zinc-500">Production persistence · tenant-scoped through the authenticated business context.</div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-center"><div><p className="text-lg font-medium text-zinc-200">No conversation selected</p><p className="mt-2 text-sm text-zinc-500">Create a production conversation from a lead to populate this inbox.</p></div></div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
