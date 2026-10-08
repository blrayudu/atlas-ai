"use client";

import { useMemo, useState } from "react";
import { scoreDemoLead } from "@/lib/demo/engine";
import { saveLead } from "@/lib/leads/repository";
import { getConversation, saveConversation } from "@/lib/conversations/repository";
import { getBusinessSettings } from "@/lib/settings/repository";
import type { Conversation } from "@/lib/conversations/types";
import type { DemoConversation, DemoLead } from "@/lib/demo/types";
import type { AIMessage } from "@/lib/ai/types";

const STORAGE_KEY = "atlas-demo-state";
const CONVERSATION_ID = "demo-brightsmile";

function getStarterMessage(): DemoConversation {
  return {
    id: "welcome",
    role: "assistant",
    content: getBusinessSettings().greeting,
    createdAt: new Date().toISOString(),
  };
}

const quickReplies = ["I need a teeth cleaning", "How much does it cost?", "What are your timings?"];

function conversationFromMessages(messages: DemoConversation[], lead?: Partial<DemoLead>, status: Conversation["status"] = "OPEN"): Conversation {
  const now = messages.at(-1)?.createdAt ?? new Date().toISOString();
  return {
    id: CONVERSATION_ID,
    title: lead?.name ? `${lead.name} · BrightSmile` : "BrightSmile visitor",
    contact: lead?.contact ?? "",
    leadId: lead?.id,
    status,
    messages,
    createdAt: messages[0]?.createdAt ?? now,
    updatedAt: now,
  };
}

export default function DemoPage() {
  const [messages, setMessages] = useState<DemoConversation[]>(() => [getStarterMessage()]);
  const [input, setInput] = useState("");
  const [lead, setLead] = useState<Partial<DemoLead>>({});
  const [isTyping, setIsTyping] = useState(false);
  const [saved, setSaved] = useState(false);
  const [booked, setBooked] = useState(false);
  const [aiProvider, setAiProvider] = useState("deterministic-fallback");

  const score = useMemo(() => scoreDemoLead(lead), [lead]);
  const ready = Boolean(lead.name && lead.contact && lead.service && lead.preferredTime);

  const persistConversation = (nextMessages: DemoConversation[], nextLead = lead, status: Conversation["status"] = "OPEN") => {
    saveConversation(conversationFromMessages(nextMessages, nextLead, status));
  };

  const sendMessage = async (value = input) => {
    const message = value.trim();
    if (!message || isTyping) return;

    const userMessage: DemoConversation = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
      createdAt: new Date().toISOString(),
    };
    const messagesAfterUser = [...messages, userMessage];
    const history: AIMessage[] = messages.map(({ role, content }) => ({ role, content }));
    const business = getBusinessSettings();

    setInput("");
    setMessages(messagesAfterUser);
    persistConversation(messagesAfterUser, lead);
    setIsTyping(true);

    try {
      const response = await fetch("/api/ai/receptionist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, lead, business }),
      });
      const result = (await response.json()) as {
        reply?: string;
        lead?: Partial<DemoLead>;
        provider?: string;
        usedFallback?: boolean;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error || "AI request failed");

      const nextLead = { ...lead, ...(result.lead || {}) };
      const assistantMessage: DemoConversation = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: result.reply || "I’m sorry, I couldn’t process that. Could you try again?",
        createdAt: new Date().toISOString(),
      };
      const nextMessages = [...messagesAfterUser, assistantMessage];
      setLead(nextLead);
      setMessages(nextMessages);
      setAiProvider(result.provider || "unknown");
      persistConversation(nextMessages, nextLead, nextLead.name && nextLead.contact ? "QUALIFIED" : "OPEN");
    } catch {
      const assistantMessage: DemoConversation = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "I’m having trouble connecting right now. Please try again in a moment.",
        createdAt: new Date().toISOString(),
      };
      setMessages([...messagesAfterUser, assistantMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const createLead = () => {
    if (!ready) return;
    const newLead: DemoLead = {
      id: `demo-${Date.now()}`,
      name: lead.name as string,
      contact: lead.contact as string,
      service: lead.service as string,
      preferredTime: lead.preferredTime as string,
      notes: "Captured through Atlas receptionist demo.",
      status: "HOT",
      score,
      createdAt: new Date().toISOString(),
    };

    saveLead(newLead);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lead: newLead }));
    setLead(newLead);
    setSaved(true);
    persistConversation(messages, newLead, "QUALIFIED");
  };

  const simulateBooking = () => {
    if (!saved) return;
    const appointmentId = `appointment-${Date.now()}`;
    const bookedLead: DemoLead = {
      id: lead.id as string,
      name: lead.name as string,
      contact: lead.contact as string,
      service: lead.service as string,
      preferredTime: lead.preferredTime as string,
      notes: "Captured through Atlas receptionist demo.",
      status: "BOOKED",
      score,
      createdAt: lead.createdAt as string,
    };
    saveLead(bookedLead);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lead: bookedLead, appointment: { id: appointmentId, leadId: bookedLead.id, name: bookedLead.name, service: bookedLead.service, preferredTime: bookedLead.preferredTime, createdAt: new Date().toISOString() } }));
    setLead(bookedLead);
    setBooked(true);
    persistConversation(messages, bookedLead, "BOOKED");
  };

  const resetDemo = () => {
    const fresh = [getStarterMessage()];
    setMessages(fresh);
    setInput("");
    setLead({});
    setSaved(false);
    setBooked(false);
    setAiProvider("deterministic-fallback");
    window.localStorage.removeItem(STORAGE_KEY);
    const existing = getConversation(CONVERSATION_ID);
    if (existing) window.localStorage.removeItem("atlas-conversations");
  };

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-cyan-400">ATLAS AI · LIVE DEMO</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Your AI receptionist, in action.</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Talk naturally to Atlas. M8 uses a server-side Gemini provider when configured, with a deterministic fallback.</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm"><span className="text-zinc-500">AI</span><span className="ml-2 font-medium text-emerald-400">● {aiProvider}</span></div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="flex min-h-[650px] flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/70 shadow-2xl shadow-black/20">
            <div className="border-b border-zinc-800 px-5 py-4"><p className="font-medium">BrightSmile Dental Clinic</p><p className="text-xs text-zinc-500">Atlas receptionist · online</p></div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.map((message) => <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}><div className={message.role === "user" ? "max-w-[82%] rounded-2xl rounded-br-md bg-cyan-500 px-4 py-3 text-sm text-zinc-950" : "max-w-[82%] rounded-2xl rounded-bl-md border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm leading-6 text-zinc-200"}>{message.content}</div></div>)}
              {isTyping && <div className="text-sm text-zinc-500">Atlas is thinking…</div>}
            </div>
            <div className="border-t border-zinc-800 p-4">
              <div className="mb-3 flex flex-wrap gap-2">{quickReplies.map((reply) => <button key={reply} onClick={() => void sendMessage(reply)} className="rounded-full border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300">{reply}</button>)}</div>
              <div className="flex gap-2"><input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void sendMessage()} placeholder="Type your message…" aria-label="Message Atlas" className="min-w-0 flex-1 rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm outline-none placeholder:text-zinc-600 focus:border-cyan-400" /><button onClick={() => void sendMessage()} disabled={!input.trim() || isTyping} className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40">Send</button></div>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Lead qualification</p>
              <div className="mt-4 flex items-end justify-between"><div><p className="text-3xl font-semibold">{score}</p><p className="text-xs text-zinc-500">lead score</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${booked ? "bg-emerald-500/15 text-emerald-300" : ready ? "bg-orange-500/15 text-orange-300" : "bg-zinc-800 text-zinc-400"}`}>{booked ? "BOOKED" : ready ? "HOT" : "QUALIFYING"}</span></div>
              <div className="mt-5 space-y-3 text-sm">{[["Name", lead.name], ["Contact", lead.contact], ["Intent", lead.service], ["Preferred time", lead.preferredTime]].map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-zinc-800 pb-2"><span className="text-zinc-500">{label}</span><span className="text-right text-zinc-200">{value || "Pending"}</span></div>)}</div>
            </section>
            <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5"><p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Actions</p><button onClick={createLead} disabled={!ready || saved} className="mt-4 w-full rounded-2xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40">{saved ? "Lead captured ✓" : "Create qualified lead"}</button><button onClick={simulateBooking} disabled={!saved || booked} className="mt-2 w-full rounded-2xl border border-zinc-700 px-4 py-3 text-sm font-semibold text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40">{booked ? "Appointment simulated ✓" : "Simulate appointment"}</button><button onClick={resetDemo} className="mt-2 w-full rounded-2xl border border-zinc-800 px-4 py-2.5 text-xs text-zinc-500 hover:text-zinc-300">Reset demo</button>{saved && <p className="mt-3 text-xs leading-5 text-emerald-400">Lead and conversation saved locally. Open Conversations to inspect the inbox.</p>}</section>
            <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 text-sm text-zinc-400"><p className="font-medium text-zinc-200">Try saying</p><p className="mt-2 leading-6">“I’m Lokesh, I need teeth whitening tomorrow evening. You can reach me at 9876543210.”</p></section>
          </aside>
        </div>
      </div>
    </main>
  );
}
