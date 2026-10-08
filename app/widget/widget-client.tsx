"use client";

import { useState } from "react";
import type { AIMessage } from "@/lib/ai/types";
import type { DemoLead } from "@/lib/demo/types";

type WidgetMessage = AIMessage & { id: string };

const STARTER = "Hi! I’m Atlas, the AI receptionist. How can I help you today?";

export default function WidgetClient({ widgetKey }: { widgetKey: string }) {
  const [messages, setMessages] = useState<WidgetMessage[]>([
    { id: "welcome", role: "assistant", content: widgetKey ? STARTER : "This Atlas widget is not configured yet." },
  ]);
  const [input, setInput] = useState("");
  const [lead, setLead] = useState<Partial<DemoLead>>({});
  const [typing, setTyping] = useState(false);

  const send = async () => {
    const message = input.trim();
    if (!message || typing || !widgetKey) return;

    const user: WidgetMessage = { id: crypto.randomUUID(), role: "user", content: message };
    const nextMessages = [...messages, user];
    const history: AIMessage[] = messages.map(({ role, content }) => ({ role, content }));
    setMessages(nextMessages);
    setInput("");
    setTyping(true);

    try {
      const response = await fetch("/api/widget/receptionist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgetKey, message, history, lead }),
      });
      const result = (await response.json()) as { reply?: string; lead?: Partial<DemoLead>; error?: string };
      if (!response.ok) throw new Error(result.error || "Request failed");

      setLead((current) => ({ ...current, ...(result.lead || {}) }));
      setMessages([
        ...nextMessages,
        { id: crypto.randomUUID(), role: "assistant", content: result.reply || "Could you tell me a little more?" },
      ]);
    } catch {
      setMessages([
        ...nextMessages,
        { id: crypto.randomUUID(), role: "assistant", content: "I’m having trouble connecting right now. Please try again shortly." },
      ]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <main className="flex h-screen min-h-[520px] flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-900 px-4 py-3">
        <p className="text-sm font-semibold">Atlas AI</p>
        <p className="mt-0.5 text-xs text-emerald-400">● AI receptionist online</p>
      </header>

      <section className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={message.role === "user" ? "max-w-[84%] rounded-2xl rounded-br-md bg-cyan-400 px-3.5 py-2.5 text-sm text-zinc-950" : "max-w-[84%] rounded-2xl rounded-bl-md border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm leading-5 text-zinc-200"}>
              {message.content}
            </div>
          </div>
        ))}
        {typing && <p className="text-xs text-zinc-500">Atlas is typing…</p>}
      </section>

      {lead.name && lead.contact && (
        <div className="border-t border-zinc-800 bg-zinc-900/80 px-4 py-2 text-xs text-emerald-300">
          Thanks, {lead.name}. I have your contact details and can help with the next step.
        </div>
      )}

      <footer className="border-t border-zinc-800 bg-zinc-900 p-3">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") void send(); }}
            placeholder={widgetKey ? "Ask Atlas anything…" : "Widget not configured"}
            aria-label="Message Atlas"
            disabled={!widgetKey}
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none placeholder:text-zinc-600 focus:border-cyan-400 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={!input.trim() || typing || !widgetKey}
            className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-zinc-600">Powered by Atlas AI</p>
      </footer>
    </main>
  );
}
