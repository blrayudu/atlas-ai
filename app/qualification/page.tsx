"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  defaultQualificationProfile,
  evaluateQualification,
  getQualificationConfig,
  saveQualificationConfig,
  type IdealCustomerProfile,
  type QualificationDecision,
  type QualificationPolicy,
  type QualificationResult,
} from "@/lib/qualification";
import { getOpportunities, updateOpportunityStatus } from "@/lib/opportunities";
import type { Opportunity } from "@/lib/opportunities";

const BUSINESS_ID = "demo-business";
const DECISIONS: QualificationDecision[] = ["HOT", "QUALIFIED", "QUALIFYING", "REVIEW", "DO_NOT_CONTACT", "INVALID"];

const DEFAULT_PROFILE: IdealCustomerProfile = {
  ...defaultQualificationProfile(),
  serviceKeywords: ["service", "consulting", "agency"],
  locations: [],
  customerTypes: [],
};

export default function QualificationPage() {
  const [profile, setProfile] = useState<IdealCustomerProfile>(DEFAULT_PROFILE);
  const [policy, setPolicy] = useState<QualificationPolicy>({ requireContactable: true, requireIdentity: true });
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [results, setResults] = useState<QualificationResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const refresh = () => {
    const next = getOpportunities(BUSINESS_ID);
    setOpportunities(next);
    setResults(next.map((opportunity) => evaluateQualification({ opportunity, profile, policy })));
  };

  useEffect(() => {
    const config = getQualificationConfig(BUSINESS_ID);
    if (config) {
      setProfile(config.profile);
      setPolicy(config.policy);
      const next = getOpportunities(BUSINESS_ID);
      setOpportunities(next);
      setResults(next.map((opportunity) => evaluateQualification({ opportunity, profile: config.profile, policy: config.policy })));
      return;
    }
    refresh();
  }, []);

  const selected = useMemo(
    () => results.find((result) => result.opportunityId === selectedId) ?? results[0] ?? null,
    [results, selectedId],
  );
  const selectedOpportunity = opportunities.find((opportunity) => opportunity.id === selected?.opportunityId) ?? null;

  const counts = useMemo(
    () => Object.fromEntries(DECISIONS.map((decision) => [decision, results.filter((result) => result.decision === decision).length])) as Record<QualificationDecision, number>,
    [results],
  );

  const saveConfig = () => {
    saveQualificationConfig({ businessId: BUSINESS_ID, profile, policy, updatedAt: new Date().toISOString() });
    setSaved(true);
    setNotice("Qualification policy saved. Re-evaluating the current opportunity set.");
    refresh();
    window.setTimeout(() => setSaved(false), 1800);
  };

  const applyDecision = () => {
    if (!selected || !selectedOpportunity) return;
    const statusMap: Partial<Record<QualificationDecision, Opportunity["status"]>> = {
      HOT: "HOT",
      QUALIFIED: "QUALIFIED",
      QUALIFYING: "QUALIFYING",
      DO_NOT_CONTACT: "DO_NOT_CONTACT",
      INVALID: "INVALID",
    };
    const nextStatus = statusMap[selected.decision];
    if (!nextStatus) {
      setNotice("Review decisions stay in the qualification layer until evidence changes.");
      return;
    }
    updateOpportunityStatus(selectedOpportunity.id, nextStatus, BUSINESS_ID);
    setNotice(`Applied ${selected.decision.replaceAll("_", " ")} to ${selectedOpportunity.name || "the opportunity"}.`);
    refresh();
  };

  const updateList = (key: keyof IdealCustomerProfile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value.split(",").map((item) => item.trim()).filter(Boolean) }));
  };

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-3 text-sm text-zinc-500"><Link href="/dashboard" className="hover:text-zinc-200">Atlas AI</Link><span>/</span><span>Qualification</span></div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Qualification control center</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Turn fit, intent, contactability, and required signals into an explicit decision before engagement.</p>
          </div>
          <Link href="/opportunities" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05]">Open opportunities →</Link>
        </header>

        {notice ? <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div> : null}

        <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {DECISIONS.map((decision) => <Metric key={decision} label={decision.replaceAll("_", " ")} value={counts[decision]} />)}
        </section>

        <section className="mt-8 grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Policy</p><h2 className="mt-2 text-2xl font-semibold">Ideal customer profile</h2></div><span className="text-xs text-zinc-600">Tenant: {BUSINESS_ID}</span></div>
            <div className="mt-6 space-y-5">
              <ListField label="Service keywords" value={profile.serviceKeywords.join(", ")} onChange={(value) => updateList("serviceKeywords", value)} placeholder="service, consulting, agency" />
              <ListField label="Locations" value={profile.locations.join(", ")} onChange={(value) => updateList("locations", value)} placeholder="Bengaluru, Hyderabad" />
              <ListField label="Customer types" value={profile.customerTypes.join(", ")} onChange={(value) => updateList("customerTypes", value)} placeholder="startup, SMB, enterprise" />
              <div className="grid grid-cols-2 gap-3"><NumberField label="Min fit" value={profile.minFitScore} onChange={(value) => setProfile({ ...profile, minFitScore: value })} /><NumberField label="Min intent" value={profile.minIntentScore} onChange={(value) => setProfile({ ...profile, minIntentScore: value })} /><NumberField label="Min qualification" value={profile.minQualificationScore} onChange={(value) => setProfile({ ...profile, minQualificationScore: value })} /><NumberField label="HOT threshold" value={profile.hotScore} onChange={(value) => setProfile({ ...profile, hotScore: value })} /></div>
              <div className="space-y-3 border-t border-white/10 pt-5"><Toggle label="Require contactability" checked={Boolean(policy.requireContactable)} onChange={(checked) => setPolicy({ ...policy, requireContactable: checked })} /><Toggle label="Require identity" checked={Boolean(policy.requireIdentity)} onChange={(checked) => setPolicy({ ...policy, requireIdentity: checked })} /></div>
              <button onClick={saveConfig} className="w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">{saved ? "Saved ✓" : "Save qualification policy"}</button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6">
            <div className="flex items-end justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Decision queue</p><h2 className="mt-2 text-2xl font-semibold">Evidence before action</h2></div><span className="text-xs text-zinc-600">Deterministic evaluation</span></div>
            <div className="mt-5 grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-2">
                {results.length ? results.map((result) => {
                  const opportunity = opportunities.find((item) => item.id === result.opportunityId);
                  return <button key={result.opportunityId} onClick={() => setSelectedId(result.opportunityId)} className={`w-full rounded-2xl border p-4 text-left ${selected?.opportunityId === result.opportunityId ? "border-white/20 bg-white/[0.07]" : "border-white/[0.07] bg-black/10 hover:bg-white/[0.04]"}`}><div className="flex items-start justify-between gap-3"><span className="truncate font-medium text-zinc-200">{opportunity?.name || "Unidentified opportunity"}</span><DecisionBadge decision={result.decision} /></div><p className="mt-2 text-xs text-zinc-600">Fit {result.fitScore} · Intent {result.intentScore} · Qualification {result.qualificationScore}</p></button>;
                }) : <Empty text="No opportunities are available yet. Run discovery first." />}
              </div>

              {selected && selectedOpportunity ? <DecisionDetail result={selected} opportunity={selectedOpportunity} onApply={applyDecision} /> : <Empty text="Select an opportunity to inspect the qualification evidence." />}
            </div>
          </div>
        </section>

        <footer className="mt-8 flex justify-between border-t border-white/10 pt-6 text-xs text-zinc-600"><span>Atlas AI · RE-13 · qualification layer</span><Link href="/dashboard" className="hover:text-zinc-300">Back to command center</Link></footer>
      </div>
    </main>
  );
}

function DecisionDetail({ result, opportunity, onApply }: { result: QualificationResult; opportunity: Opportunity; onApply: () => void }) {
  return <article className="rounded-2xl border border-white/[0.08] bg-black/10 p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Qualification evidence</p><h3 className="mt-2 text-xl font-semibold">{opportunity.name || "Unidentified opportunity"}</h3></div><DecisionBadge decision={result.decision} /></div><div className="mt-5 grid grid-cols-3 gap-3"><Score label="Fit" value={result.fitScore} /><Score label="Intent" value={result.intentScore} /><Score label="Total" value={result.qualificationScore} /></div><div className="mt-5 space-y-3"><div><p className="text-xs uppercase tracking-[0.15em] text-zinc-600">Why</p>{result.reasons.length ? result.reasons.map((reason) => <p key={reason} className="mt-2 text-sm text-zinc-400">✓ {reason}</p>) : <p className="mt-2 text-sm text-zinc-600">No positive threshold reached yet.</p>}</div>{result.missingRequirements.length ? <div><p className="mt-5 text-xs uppercase tracking-[0.15em] text-zinc-600">Missing requirements</p>{result.missingRequirements.map((item) => <p key={item} className="mt-2 text-sm text-amber-300">• {item}</p>)}</div> : null}</div><div className="mt-6 flex flex-wrap items-center gap-3"><button onClick={onApply} disabled={result.decision === "REVIEW"} className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40">Apply decision</button><span className="text-xs text-zinc-600">No engagement is triggered by this action.</span></div></article>;
}

function DecisionBadge({ decision }: { decision: QualificationDecision }) { return <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">{decision.replaceAll("_", " ")}</span>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-2 text-2xl font-semibold text-zinc-200">{value}</p></div>; }
function Score({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-white/[0.07] p-3"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-1 text-lg font-semibold text-zinc-200">{value}</p></div>; }
function Empty({ text }: { text: string }) { return <div className="flex min-h-56 items-center justify-center rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-600">{text}</div>; }
function ListField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) { return <label className="block"><span className="mb-2 block text-xs text-zinc-500">{label}</span><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-zinc-200 outline-none placeholder:text-zinc-700 focus:border-white/20" /></label>; }
function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) { return <label className="block"><span className="mb-2 block text-xs text-zinc-500">{label}</span><input type="number" min={0} max={100} value={value} onChange={(event) => onChange(Math.max(0, Math.min(100, Number(event.target.value) || 0)))} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-zinc-200" /></label>; }
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) { return <label className="flex cursor-pointer items-center justify-between gap-4 text-sm text-zinc-400"><span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /></label>; }
