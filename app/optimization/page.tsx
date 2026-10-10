"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { analyzeExperiment, createAssignment, decideOptimizationRecommendation, getOptimizationDecision, saveExperimentAssignment, saveOptimizationAnalysis, saveOptimizationExperiment } from "@/lib/optimization";
import type { OptimizationExperiment } from "@/lib/optimization/types";
import type { RevenueEvent } from "@/lib/revenue";

const BUSINESS_ID = "demo-business";
const USER_ID = "business-owner";

function seedExperiment(): OptimizationExperiment {
  const now = new Date().toISOString();
  return {
    id: "demo-followup-timing",
    businessId: BUSINESS_ID,
    name: "Follow-up timing experiment",
    description: "Compare a same-day follow-up with a next-day follow-up for qualified opportunities.",
    lever: "FOLLOW_UP_TIMING",
    status: "RUNNING",
    primaryMetric: "CUSTOMER_CONVERSION",
    minimumSampleSize: 5,
    minimumLift: 0.1,
    variants: [
      { id: "control", experimentId: "demo-followup-timing", name: "Same day", description: "Follow up within the same business day.", weight: 50 },
      { id: "next-day", experimentId: "demo-followup-timing", name: "Next day", description: "Follow up on the next business day.", weight: 50 },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

function seedData(experiment: OptimizationExperiment) {
  const subjects = Array.from({ length: 14 }, (_, index) => `opportunity-${index + 1}`);
  subjects.forEach((subjectId) => saveExperimentAssignment(createAssignment(experiment, subjectId)));
  const assignments = subjects.map((subjectId) => createAssignment(experiment, subjectId));
  const events: RevenueEvent[] = assignments.map((assignment, index) => ({
    id: `event-${index + 1}`,
    businessId: BUSINESS_ID,
    type: index % 3 === 0 ? "CUSTOMER_CONVERTED" : index % 2 === 0 ? "REVENUE_REALIZED" : "FOLLOW_UP_EXECUTED",
    occurredAt: new Date(Date.now() - index * 86_400_000).toISOString(),
    opportunityId: assignment.subjectId,
    customerId: index % 3 === 0 ? `customer-${index + 1}` : undefined,
    amount: index % 2 === 0 ? 2500 : undefined,
    currency: "INR",
  }));
  return { assignments, events };
}

export default function OptimizationPage() {
  const [experiment, setExperiment] = useState<OptimizationExperiment | null>(null);
  const [analysis, setAnalysis] = useState<ReturnType<typeof analyzeExperiment> | null>(null);
  const [decision, setDecision] = useState(getOptimizationDecision("opt-demo-followup-timing-promote_variant", BUSINESS_ID));
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    const next = seedExperiment();
    saveOptimizationExperiment(next);
    const { assignments, events } = seedData(next);
    const result = analyzeExperiment(next, assignments, events);
    saveOptimizationAnalysis(result);
    setExperiment(next);
    setAnalysis(result);
    setDecision(getOptimizationDecision(result.recommendation.id, BUSINESS_ID));
    setNotice("Experiment analysis refreshed. No production policy was changed.");
  };

  const approve = () => {
    if (!analysis) return;
    const result = decideOptimizationRecommendation(analysis, "APPROVED", USER_ID, "Explicitly approved for controlled rollout review.");
    setDecision(result);
    setNotice("Recommendation approved for controlled rollout review. Atlas has not automatically changed a production policy.");
  };

  const reject = () => {
    if (!analysis) return;
    const result = decideOptimizationRecommendation(analysis, "REJECTED", USER_ID, "Business review rejected this recommendation.");
    setDecision(result);
    setNotice("Recommendation rejected. No production policy was changed.");
  };

  const winnerName = useMemo(() => {
    if (!analysis?.winnerVariantId) return null;
    return experiment?.variants.find((variant) => variant.id === analysis.winnerVariantId)?.name ?? analysis.winnerVariantId;
  }, [analysis, experiment]);

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-8 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm text-zinc-500"><Link href="/dashboard" className="hover:text-zinc-200">Atlas AI</Link> / Optimization</div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Optimization Control Center</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Run bounded revenue experiments, inspect evidence, and approve recommendations explicitly.</p>
          </div>
          <button onClick={load} className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Analyze experiment →</button>
        </header>

        {notice && <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div>}

        {!analysis ? (
          <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-8">
            <p className="text-sm text-zinc-500">RE-9</p>
            <h2 className="mt-2 text-2xl font-semibold">Production optimization controls</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-500">Start the deterministic prototype experiment to see sample sizes, conversion performance, lift, guardrails, and the approval boundary.</p>
          </section>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
              <p className="text-sm text-zinc-500">Experiment</p>
              <h2 className="mt-1 text-2xl font-semibold">{experiment?.name}</h2>
              <p className="mt-2 text-sm text-zinc-500">{experiment?.description}</p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {analysis.variants.map((variant) => {
                  const isWinner = variant.variantId === analysis.winnerVariantId;
                  return (
                    <div key={variant.variantId} className={`rounded-2xl border p-5 ${isWinner ? "border-emerald-400/30 bg-emerald-400/[0.05]" : "border-white/10 bg-black/10"}`}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium">{experiment?.variants.find((item) => item.id === variant.variantId)?.name ?? variant.variantId}</span>
                        {isWinner && <span className="rounded-full border border-emerald-400/20 px-2 py-1 text-[10px] text-emerald-300">LEADING</span>}
                      </div>
                      <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                        <Stat label="Sample" value={variant.sampleSize} />
                        <Stat label="Conversion" value={`${(variant.conversionRate * 100).toFixed(1)}%`} />
                        <Stat label="Revenue" value={`₹${variant.revenue.toLocaleString("en-IN")}`} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl border border-white/10 bg-black/10 p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-600">Guardrails</p>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <Stat label="Minimum sample / variant" value={experiment?.minimumSampleSize ?? 0} />
                  <Stat label="Minimum lift" value={`${((experiment?.minimumLift ?? 0) * 100).toFixed(0)}%`} />
                  <Stat label="Winning lift" value={analysis.winnerLift === undefined ? "—" : `${(analysis.winnerLift * 100).toFixed(1)}%`} />
                  <Stat label="Winner" value={winnerName ?? "No winner"} />
                </div>
              </div>
            </section>

            <aside className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
              <p className="text-sm text-zinc-500">Recommendation</p>
              <h2 className="mt-2 text-2xl font-semibold">{analysis.recommendation.title}</h2>
              <p className="mt-4 text-sm leading-6 text-zinc-400">{analysis.recommendation.reason}</p>
              <div className="mt-6 rounded-2xl border border-white/10 bg-black/10 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-600">Expected impact</p>
                <p className="mt-2 text-sm text-zinc-300">{analysis.recommendation.expectedImpact}</p>
                <p className="mt-4 text-xs text-zinc-600">Confidence: {(analysis.recommendation.confidence * 100).toFixed(0)}%</p>
              </div>

              <div className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-4 text-sm leading-6 text-amber-200/80">
                Approval is a human control boundary. Approving this recommendation does <strong>not</strong> automatically change follow-up policy or send messages.
              </div>

              {decision ? (
                <div className={`mt-5 rounded-2xl border p-4 text-sm ${decision.decision === "APPROVED" ? "border-emerald-400/20 bg-emerald-400/[0.05] text-emerald-200" : "border-red-400/20 bg-red-400/[0.05] text-red-200"}`}>
                  Decision: <strong>{decision.decision}</strong>
                </div>
              ) : (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <button onClick={approve} disabled={analysis.recommendation.outcome !== "PROMOTE_VARIANT"} className="rounded-xl bg-emerald-300 px-4 py-3 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-30">Approve</button>
                  <button onClick={reject} className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05]">Reject</button>
                </div>
              )}
            </aside>
          </div>
        )}

        <footer className="mt-8 border-t border-white/10 pt-6 text-xs text-zinc-600">RE-9 · Human-approved optimization controls · No automatic production changes</footer>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div><p className="text-xs text-zinc-600">{label}</p><p className="mt-1 font-semibold text-zinc-200">{value}</p></div>;
}
