"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { listPreparedEngagements, savePreparedEngagement, type EngagementPreparation } from "@/lib/engagement/repository";
import { createEngagementAction, decideEngagementAction, listEngagementActions, type EngagementAction } from "@/lib/engagement";

const BUSINESS_ID = "demo-business";

export default function EngagementActionsPage() {
  const [prepared, setPrepared] = useState<EngagementPreparation[]>([]);
  const [actions, setActions] = useState<EngagementAction[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = () => {
    setPrepared(listPreparedEngagements(BUSINESS_ID));
    setActions(listEngagementActions(BUSINESS_ID));
  };

  useEffect(() => {
    const timer = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const pending = useMemo(() => actions.filter((item) => item.status === "PENDING").length, [actions]);
  const approved = useMemo(() => actions.filter((item) => item.status === "APPROVED").length, [actions]);

  const queuePreparation = (item: EngagementPreparation) => {
    const action = createEngagementAction(item);
    setNotice(action ? "Action queued for explicit approval. Nothing has been sent." : "This preparation cannot be queued because it is blocked, do-not-contact, or has no direct channel.");
    refresh();
  };

  const decide = (id: string, decision: "APPROVE" | "REJECT" | "CANCEL") => {
    const result = decideEngagementAction(BUSINESS_ID, id, decision, decision === "APPROVE" ? "Manually approved for the next executor boundary." : `Manually ${decision.toLowerCase()}d.`);
    setNotice(result ? `Action ${decision.toLowerCase()}d. No outbound message or call was sent.` : "Only pending actions can be decided.");
    refresh();
  };

  return <main className="min-h-screen bg-[#07080a] text-zinc-100"><div className="mx-auto max-w-6xl px-5 py-8 lg:px-8">
    <header className="flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><div className="flex gap-3 text-sm text-zinc-500"><Link href="/engagement" className="hover:text-zinc-200">Engagement</Link><span>/</span><span>Actions</span></div><h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Engagement action queue</h1><p className="mt-3 max-w-2xl text-zinc-400">Turn eligible preparations into explicit, auditable approval decisions before any future executor is allowed to act.</p></div><Link href="/qualification" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05]">Qualification →</Link></header>
    {notice && <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div>}
    <section className="mt-8 grid gap-3 sm:grid-cols-3"><Metric label="Prepared records" value={prepared.length}/><Metric label="Pending approval" value={pending}/><Metric label="Approved" value={approved}/></section>
    <section className="mt-8 grid gap-6 lg:grid-cols-2">
      <Panel title="Prepared engagements" subtitle="Eligible preparations can be queued once. Blocked and do-not-contact records remain out of the action queue."><div className="space-y-3">{prepared.length ? prepared.map((item) => <div key={item.opportunityId} className="rounded-2xl border border-white/[0.08] bg-black/10 p-4"><div className="flex items-start justify-between gap-4"><div><p className="font-medium">{item.opportunityId}</p><p className="mt-1 text-xs text-zinc-500">{item.channel} · {item.recipient ?? "No recipient"}</p></div><Badge value={item.readiness}/></div><button onClick={() => queuePreparation(item)} className="mt-4 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950">Queue for approval</button></div>) : <Empty text="No prepared engagements yet. Prepare one from the engagement readiness page."/>}</div></Panel>
      <Panel title="Approval queue" subtitle="Approval changes state only. It does not send email, phone, WhatsApp, or platform messages."><div className="space-y-3">{actions.length ? actions.map((item) => <ActionCard key={item.id} action={item} onDecide={decide}/>) : <Empty text="No engagement actions queued."/>}</div></Panel>
    </section>
    <footer className="mt-8 border-t border-white/10 pt-6 text-xs text-zinc-600">Atlas AI · RE-15 · approval boundary only · no outbound executor</footer>
  </div></main>;
}

function ActionCard({ action, onDecide }: { action: EngagementAction; onDecide: (id: string, decision: "APPROVE" | "REJECT" | "CANCEL") => void }) {
  return <article className="rounded-2xl border border-white/[0.08] bg-black/10 p-4"><div className="flex items-start justify-between gap-4"><div><p className="font-medium">{action.opportunityId}</p><p className="mt-1 text-xs text-zinc-500">{action.channel} · {action.recipient}</p></div><Badge value={action.status}/></div><p className="mt-3 text-xs text-zinc-600">Created {new Date(action.createdAt).toLocaleString()}</p>{action.status === "PENDING" && <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => onDecide(action.id, "APPROVE")} className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950">Approve</button><button onClick={() => onDecide(action.id, "REJECT")} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300">Reject</button><button onClick={() => onDecide(action.id, "CANCEL")} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300">Cancel</button></div>}</article>;
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) { return <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6"><h2 className="text-2xl font-semibold">{title}</h2><p className="mt-2 text-sm text-zinc-500">{subtitle}</p><div className="mt-5">{children}</div></div>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>; }
function Badge({ value }: { value: string }) { return <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">{value.replaceAll("_", " ")}</span>; }
function Empty({ text }: { text: string }) { return <div className="flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-600">{text}</div>; }
