"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getOpportunities, type Opportunity } from "@/lib/opportunities";
import { evaluateQualification, getQualificationConfig, defaultQualificationProfile, type QualificationDecision, type QualificationPolicy } from "@/lib/qualification";
import { defaultEngagementPolicy, evaluateEngagementReadiness, prepareEngagement, getEngagementPolicy, saveEngagementPolicy, listPreparedEngagements, savePreparedEngagement, type EngagementPolicy, type EngagementReadinessResult } from "@/lib/engagement";

const BUSINESS_ID = "demo-business";
const DECISIONS: QualificationDecision[] = ["HOT", "QUALIFIED", "QUALIFYING", "REVIEW", "DO_NOT_CONTACT", "INVALID"];
const DEFAULT_QUALIFICATION = defaultQualificationProfile();
const DEFAULT_POLICY: QualificationPolicy = { requireContactable: true, requireIdentity: true };

export default function EngagementPage() {
  const [policy, setPolicy] = useState<EngagementPolicy>(defaultEngagementPolicy());
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [results, setResults] = useState<EngagementReadinessResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prepared, setPrepared] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = () => {
    const next = getOpportunities(BUSINESS_ID);
    const qualificationConfig = getQualificationConfig(BUSINESS_ID);
    const profile = qualificationConfig?.profile ?? DEFAULT_QUALIFICATION;
    const qualificationPolicy = qualificationConfig?.policy ?? DEFAULT_POLICY;
    const engagementPolicy = getEngagementPolicy(BUSINESS_ID) ?? policy;
    setOpportunities(next);
    setResults(next.map((opportunity) => {
      const qualification = evaluateQualification({ opportunity, profile, policy: qualificationPolicy });
      return evaluateEngagementReadiness({ opportunity, qualificationDecision: qualification.decision, policy: engagementPolicy });
    }));
    setPrepared(listPreparedEngagements(BUSINESS_ID).length);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = getEngagementPolicy(BUSINESS_ID);
      if (stored) setPolicy(stored);
      refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selected = useMemo(() => results.find((result) => result.opportunityId === selectedId) ?? results[0] ?? null, [results, selectedId]);
  const selectedOpportunity = opportunities.find((item) => item.id === selected?.opportunityId) ?? null;
  const counts = useMemo(() => ({ ready: results.filter((r) => r.readiness === "READY").length, review: results.filter((r) => r.readiness === "NEEDS_REVIEW").length, blocked: results.filter((r) => r.readiness === "BLOCKED").length, dnc: results.filter((r) => r.readiness === "DO_NOT_CONTACT").length }), [results]);

  const savePolicy = () => {
    const safePolicy = { ...policy, maxActionsPerRun: Math.max(1, Math.min(100, policy.maxActionsPerRun)) };
    saveEngagementPolicy(BUSINESS_ID, safePolicy);
    setPolicy(safePolicy);
    setNotice("Engagement policy saved. No outbound action was sent.");
    refresh();
  };

  const prepare = () => {
    if (!selected || !selectedOpportunity) return;
    const qualificationConfig = getQualificationConfig(BUSINESS_ID);
    const qualification = evaluateQualification({ opportunity: selectedOpportunity, profile: qualificationConfig?.profile ?? DEFAULT_QUALIFICATION, policy: qualificationConfig?.policy ?? DEFAULT_POLICY });
    const preparation = prepareEngagement({ opportunity: selectedOpportunity, qualificationDecision: qualification.decision, policy }, BUSINESS_ID);
    savePreparedEngagement(preparation);
    setNotice(preparation.readiness === "READY" ? "Engagement prepared. Sending remains a separate gated action." : "Preparation recorded, but the opportunity remains gated by the current policy.");
    refresh();
  };

  return <main className="min-h-screen bg-[#07080a] text-zinc-100"><div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
    <header className="flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><div className="flex gap-3 text-sm text-zinc-500"><Link href="/dashboard" className="hover:text-zinc-200">Atlas AI</Link><span>/</span><span>Engagement</span></div><h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Engagement readiness</h1><p className="mt-3 max-w-2xl text-zinc-400">Prepare qualified opportunities for a controlled next action without sending anything automatically.</p></div><Link href="/qualification" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05]">Qualification →</Link></header>
    {notice && <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div>}
    <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><Metric label="Ready" value={counts.ready}/><Metric label="Needs review" value={counts.review}/><Metric label="Blocked" value={counts.blocked}/><Metric label="Do not contact" value={counts.dnc}/><Metric label="Prepared" value={prepared}/></section>
    <section className="mt-8 grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6"><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Safety policy</p><h2 className="mt-2 text-2xl font-semibold">Engagement gates</h2><div className="mt-6 space-y-4"><Toggle label="Enable engagement actions" checked={policy.enabled} onChange={(v)=>setPolicy({...policy,enabled:v})}/><Toggle label="Require contactability" checked={policy.requireContactable} onChange={(v)=>setPolicy({...policy,requireContactable:v})}/><Toggle label="Require identity" checked={policy.requireIdentity} onChange={(v)=>setPolicy({...policy,requireIdentity:v})}/><Toggle label="Require source evidence" checked={policy.requireSourceEvidence} onChange={(v)=>setPolicy({...policy,requireSourceEvidence:v})}/><Toggle label="Require manual approval" checked={policy.requireManualApproval} onChange={(v)=>setPolicy({...policy,requireManualApproval:v})}/><label className="block border-t border-white/10 pt-4"><span className="text-xs text-zinc-500">Max actions per run</span><input type="number" min={1} max={100} value={policy.maxActionsPerRun} onChange={(e)=>setPolicy({...policy,maxActionsPerRun:Number(e.target.value)||1})} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm"/></label><div><p className="text-xs text-zinc-500">Allowed qualification decisions</p><div className="mt-2 flex flex-wrap gap-2">{DECISIONS.map((decision)=><button key={decision} onClick={()=>setPolicy({...policy,allowedDecisions:policy.allowedDecisions.includes(decision)?policy.allowedDecisions.filter(d=>d!==decision):[...policy.allowedDecisions,decision]})} className={`rounded-full border px-3 py-1.5 text-xs ${policy.allowedDecisions.includes(decision)?"border-white/20 bg-white/[0.08] text-zinc-200":"border-white/10 text-zinc-600"}`}>{decision.replaceAll("_"," ")}</button>)}</div></div><button onClick={savePolicy} className="w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950">Save engagement policy</button></div></div>
      <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6"><div className="flex items-end justify-between"><div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Readiness queue</p><h2 className="mt-2 text-2xl font-semibold">Gate before action</h2></div><span className="text-xs text-zinc-600">No outbound sending</span></div><div className="mt-5 grid gap-3 lg:grid-cols-[0.9fr_1.1fr]"><div className="space-y-2">{results.length?results.map(result=>{const opportunity=opportunities.find(item=>item.id===result.opportunityId);return <button key={result.opportunityId} onClick={()=>setSelectedId(result.opportunityId)} className={`w-full rounded-2xl border p-4 text-left ${selected?.opportunityId===result.opportunityId?"border-white/20 bg-white/[0.07]":"border-white/[0.07] bg-black/10"}`}><div className="flex justify-between gap-3"><span className="truncate font-medium">{opportunity?.name||"Unidentified opportunity"}</span><Badge value={result.readiness}/></div><p className="mt-2 text-xs text-zinc-600">Qualification: {result.qualificationDecision}</p></button>}) : <Empty text="No opportunities available. Run discovery first."/>}</div>{selected&&selectedOpportunity?<Detail result={selected} opportunity={selectedOpportunity} onPrepare={prepare}/>:<Empty text="Select an opportunity to inspect readiness."/>}</div></div>
    </section><footer className="mt-8 border-t border-white/10 pt-6 text-xs text-zinc-600">Atlas AI · RE-14 · engagement readiness layer</footer>
  </div></main>;
}

function Detail({result,opportunity,onPrepare}:{result:EngagementReadinessResult;opportunity:Opportunity;onPrepare:()=>void}){return <article className="rounded-2xl border border-white/[0.08] bg-black/10 p-5"><div className="flex justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.15em] text-zinc-600">Gate evidence</p><h3 className="mt-2 text-xl font-semibold">{opportunity.name||"Unidentified opportunity"}</h3></div><Badge value={result.readiness}/></div><div className="mt-5 space-y-3"><p className="text-sm text-zinc-400">Qualification decision: <span className="text-zinc-200">{result.qualificationDecision}</span></p>{result.reasons.map(reason=><p key={reason} className="text-sm text-zinc-400">✓ {reason}</p>)}{result.blockers.length>0&&<div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.04] p-4">{result.blockers.map(blocker=><p key={blocker} className="text-sm text-amber-200">• {blocker}</p>)}</div>}</div><div className="mt-6 flex items-center gap-3"><button onClick={onPrepare} className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950">Prepare engagement</button><span className="text-xs text-zinc-600">Preparation only — no message or call is sent.</span></div></article>}
function Metric({label,value}:{label:string;value:number}){return <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>}
function Badge({value}:{value:string}){return <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">{value.replaceAll("_"," ")}</span>}
function Empty({text}:{text:string}){return <div className="flex min-h-56 items-center justify-center rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-600">{text}</div>}
function Toggle({label,checked,onChange}:{label:string;checked:boolean;onChange:(value:boolean)=>void}){return <label className="flex cursor-pointer items-center justify-between gap-4 text-sm text-zinc-400"><span>{label}</span><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/></label>}
