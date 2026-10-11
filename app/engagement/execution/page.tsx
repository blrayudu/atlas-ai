"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  createDryRunEngagementExecutor,
  listEngagementActions,
  listEngagementExecutions,
  recordEngagementExecution,
  type EngagementAction,
  type EngagementExecutionResult,
} from "@/lib/engagement";

const BUSINESS_ID = "demo-business";

export default function EngagementExecutionPage() {
  const [actions, setActions] = useState<EngagementAction[]>([]);
  const [executions, setExecutions] = useState<EngagementExecutionResult[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = () => {
    setActions(listEngagementActions(BUSINESS_ID));
    setExecutions(listEngagementExecutions(BUSINESS_ID));
  };

  useEffect(() => {
    const timer = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const approved = useMemo(() => actions.filter((item) => item.status === "APPROVED"), [actions]);
  const executedIds = useMemo(() => new Set(executions.map((item) => item.actionId)), [executions]);
  const readyToRun = approved.filter((item) => !executedIds.has(item.id));

  const execute = async (action: EngagementAction) => {
    if (executedIds.has(action.id)) {
      setNotice("This action already has an execution record. Duplicate execution was prevented.");
      return;
    }

    const executor = createDryRunEngagementExecutor();
    const result = await executor.execute({
      businessId: BUSINESS_ID,
      action,
      requestedAt: new Date().toISOString(),
    });
    recordEngagementExecution(result);
    setNotice(result.status === "NOT_EXECUTED"
      ? "Execution boundary reached safely. No message, call, or platform action was sent."
      : `Execution blocked: ${result.reason}`);
    refresh();
  };

  return <main className="min-h-screen bg-[#07080a] text-zinc-100"><div className="mx-auto max-w-6xl px-5 py-8 lg:px-8">
    <header className="flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><div className="flex gap-3 text-sm text-zinc-500"><Link href="/engagement/actions" className="hover:text-zinc-200">Actions</Link><span>/</span><span>Execution</span></div><h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Engagement execution boundary</h1><p className="mt-3 max-w-2xl text-zinc-400">Approved actions can reach the provider-neutral executor boundary, where eligibility and idempotency are checked before any future provider integration.</p></div><Link href="/engagement/actions" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05]">← Action queue</Link></header>
    {notice && <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div>}
    <section className="mt-8 grid gap-3 sm:grid-cols-3"><Metric label="Approved actions" value={approved.length}/><Metric label="Ready for boundary" value={readyToRun.length}/><Metric label="Execution records" value={executions.length}/></section>
    <section className="mt-8 grid gap-6 lg:grid-cols-2">
      <Panel title="Approved actions" subtitle="Only approved actions can reach the executor. The current executor is deliberately dry-run only."><div className="space-y-3">{approved.length ? approved.map((item) => <article key={item.id} className="rounded-2xl border border-white/[0.08] bg-black/10 p-4"><div className="flex items-start justify-between gap-4"><div><p className="font-medium">{item.opportunityId}</p><p className="mt-1 text-xs text-zinc-500">{item.channel} · {item.recipient ?? "No recipient"}</p></div><Badge value={item.status}/></div><button disabled={executedIds.has(item.id)} onClick={() => void execute(item)} className="mt-4 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40">{executedIds.has(item.id) ? "Already recorded" : "Run boundary"}</button></article>) : <Empty text="No approved actions are available. Approve an action from the action queue first."/>}</div></Panel>
      <Panel title="Execution audit" subtitle="Every boundary attempt is tenant-scoped and recorded. NOT_EXECUTED means no provider action occurred."><div className="space-y-3">{executions.length ? executions.map((item) => <article key={item.id} className="rounded-2xl border border-white/[0.08] bg-black/10 p-4"><div className="flex items-start justify-between gap-4"><div><p className="font-medium">{item.opportunityId}</p><p className="mt-1 text-xs text-zinc-500">{item.channel} · action {item.actionId}</p></div><Badge value={item.status}/></div><p className="mt-3 text-sm text-zinc-400">{item.reason}</p><p className="mt-2 text-xs text-zinc-600">{new Date(item.executedAt).toLocaleString()}</p></article>) : <Empty text="No execution attempts recorded."/>}</div></Panel>
    </section>
    <footer className="mt-8 border-t border-white/10 pt-6 text-xs text-zinc-600">Atlas AI · RE-16 · provider-neutral execution boundary · no outbound executor configured</footer>
  </div></main>;
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) { return <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6"><h2 className="text-2xl font-semibold">{title}</h2><p className="mt-2 text-sm text-zinc-500">{subtitle}</p><div className="mt-5">{children}</div></div>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>; }
function Badge({ value }: { value: string }) { return <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">{value.replaceAll("_", " ")}</span>; }
function Empty({ text }: { text: string }) { return <div className="flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-600">{text}</div>; }
