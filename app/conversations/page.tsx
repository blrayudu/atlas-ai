"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getConversations } from "@/lib/conversations/repository";
import type { Conversation } from "@/lib/conversations/types";

function formatTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unknown";
  return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const items = getConversations();
      setConversations(items);
      setSelectedId((current) => current ?? items[0]?.id ?? null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) =>
      [conversation.title, conversation.contact, conversation.status, ...conversation.messages.map((message) => message.content)]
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
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Conversation inbox</h1>
            <p className="mt-2 text-sm text-zinc-400">Review receptionist conversations and their linked lead context.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/demo" className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 hover:border-zinc-500">Open demo</Link>
            <Link href="/dashboard" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Dashboard</Link>
          </div>
        </header>

        <div className="grid min-h-[680px] overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/70 lg:grid-cols-[360px_1fr]">
          <section className="border-b border-zinc-800 lg:border-b-0 lg:border-r">
            <div className="border-b border-zinc-800 p-4">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none placeholder:text-zinc-600 focus:border-cyan-400" />
              <p className="mt-3 text-xs text-zinc-500">{filtered.length} conversation{filtered.length === 1 ? "" : "s"}</p>
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              {filtered.map((conversation) => {
                const last = conversation.messages.at(-1);
                const active = selected?.id === conversation.id;
                return (
                  <button key={conversation.id} onClick={() => setSelectedId(conversation.id)} className={`w-full border-b border-zinc-800 p-4 text-left transition ${active ? "bg-zinc-800/70" : "hover:bg-zinc-800/40"}`}>
                    <div className="flex items-start justify-between gap-3"><p className="truncate text-sm font-medium">{conversation.title}</p><span className="shrink-0 text-[11px] text-zinc-500">{formatTime(conversation.updatedAt)}</span></div>
                    <p className="mt-1 truncate text-xs text-zinc-500">{conversation.contact || "No contact captured"}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-zinc-400">{last?.content || "No messages yet"}</p>
                    <span className="mt-2 inline-flex rounded-full bg-zinc-800 px-2 py-1 text-[10px] font-medium text-zinc-400">{conversation.status}</span>
                  </button>
                );
              })}
              {!filtered.length && <div className="p-6 text-sm text-zinc-500">No conversations yet. Open the demo and send a message to create one.</div>}
            </div>
          </section>

          <section className="flex min-h-[680px] flex-col">
            {selected ? (
              <>
                <div className="border-b border-zinc-800 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{selected.title}</p><p className="mt-1 text-xs text-zinc-500">{selected.contact || "Contact pending"}</p></div><span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">{selected.status}</span></div>{selected.leadId && <p className="mt-3 text-xs text-emerald-400">Linked lead: {selected.leadId}</p>}</div>
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {selected.messages.map((message) => <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}><div className={message.role === "user" ? "max-w-[78%] rounded-2xl rounded-br-md bg-cyan-500 px-4 py-3 text-sm text-zinc-950" : "max-w-[78%] rounded-2xl rounded-bl-md border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm leading-6 text-zinc-200"}><p>{message.content}</p><p className={message.role === "user" ? "mt-2 text-[10px] text-zinc-800/70" : "mt-2 text-[10px] text-zinc-600"}>{formatTime(message.createdAt)}</p></div></div>)}
                </div>
                <div className="border-t border-zinc-800 p-4 text-xs text-zinc-500">Prototype inbox · messages are stored locally in this browser.</div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-center"><div><p className="text-lg font-medium text-zinc-200">No conversation selected</p><p className="mt-2 text-sm text-zinc-500">Start a conversation from the demo to populate this inbox.</p></div></div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
