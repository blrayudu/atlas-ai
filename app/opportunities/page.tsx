"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  convertOpportunityToLead,
  getOpportunities,
  markOpportunityContactable,
  markOpportunityReviewed,
  updateOpportunityStatus,
} from "@/lib/opportunities";
import type { Opportunity, OpportunityStatus } from "@/lib/opportunities/types";
import { mockDiscoverySource, runDiscovery } from "@/lib/discovery";
import { saveLead } from "@/lib/leads/repository";
import type { Lead } from "@/lib/leads/types";

const DEMO_BUSINESS_ID = "demo-business";

const FILTERS: Array<{ value: OpportunityStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "DISCOVERED", label: "New" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "CONTACTABLE", label: "Contactable" },
  { value: "ENGAGED", label: "Engaged" },
  { value: "QUALIFYING", label: "Qualifying" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "HOT", label: "Hot" },
  { value: "BOOKED", label: "Booked" },
  { value: "CONVERTED", label: "Converted" },
  { value: "LOST", label: "Rejected" },
];

const STATUS_LABELS: Record<OpportunityStatus, string> = {
  DISCOVERED: "Discovered",
  REVIEWED: "Reviewed",
  CONTACTABLE: "Contactable",
  ENGAGED: "Engaged",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  HOT: "Hot",
  BOOKED: "Booked",
  CONVERTED: "Converted",
  DUPLICATE: "Duplicate",
  INVALID: "Invalid",
  LOST: "Rejected",
  DO_NOT_CONTACT: "Do not contact",
};

const STATUS_TONE: Record<OpportunityStatus, string> = {
  DISCOVERED: "text-sky-300 border-sky-400/20 bg-sky-400/10",
  REVIEWED: "text-indigo-300 border-indigo-400/20 bg-indigo-400/10",
  CONTACTABLE: "text-emerald-300 border-emerald-400/20 bg-emerald-400/10",
  ENGAGED: "text-cyan-300 border-cyan-400/20 bg-cyan-400/10",
  QUALIFYING: "text-violet-300 border-violet-400/20 bg-violet-400/10",
  QUALIFIED: "text-blue-300 border-blue-400/20 bg-blue-400/10",
  HOT: "text-orange-300 border-orange-400/20 bg-orange-400/10",
  BOOKED: "text-green-300 border-green-400/20 bg-green-400/10",
  CONVERTED: "text-lime-300 border-lime-400/20 bg-lime-400/10",
  DUPLICATE: "text-zinc-400 border-white/10 bg-white/[0.04]",
  INVALID: "text-red-300 border-red-400/20 bg-red-400/10",
  LOST: "text-red-300 border-red-400/20 bg-red-400/10",
  DO_NOT_CONTACT: "text-red-300 border-red-400/20 bg-red-400/10",
};

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OpportunityStatus | "ALL">("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [discovering, setDiscovering] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = () => {
    setOpportunities(getOpportunities(DEMO_BUSINESS_ID, { search, status }));
  };

  useEffect(() => {
    let active = true;

    const boot = async () => {
      const existing = getOpportunities(DEMO_BUSINESS_ID);
      if (existing.length === 0) {
        await runDiscovery({ businessId: DEMO_BUSINESS_ID, query: "customer demand", limit: 3 }, mockDiscoverySource);
      }
      if (!active) return;
      setOpportunities(getOpportunities(DEMO_BUSINESS_ID, { search, status }));
      setLoading(false);
    };

    void boot();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) refresh();
  }, [search, status, loading]);

  const selected = useMemo(
    () => opportunities.find((opportunity) => opportunity.id === selectedId) ?? null,
    [opportunities, selectedId],
  );

  const counts = useMemo(() => {
    const all = getOpportunities(DEMO_BUSINESS_ID);
    return {
      total: all.length,
      hot: all.filter((item) => item.score >= 80).length,
      contactable: all.filter((item) => item.status === "CONTACTABLE").length,
      qualified: all.filter((item) => ["QUALIFIED", "HOT"].includes(item.status)).length,
    };
  }, [opportunities]);

  const act = (message: string, fn: () => Opportunity | null) => {
    const result = fn();
    if (!result) {
      setNotice("That action is not available for this opportunity.");
      return;
    }
    setNotice(message);
    refresh();
    setSelectedId(result.id);
  };

  const review = () => {
    if (!selected) return;
    act("Opportunity reviewed.", () => markOpportunityReviewed(selected.id, DEMO_BUSINESS_ID));
  };

  const approve = () => {
    if (!selected) return;
    act("Opportunity approved for contactability.", () => markOpportunityContactable(selected.id, DEMO_BUSINESS_ID));
  };

  const reject = () => {
    if (!selected) return;
    act("Opportunity rejected.", () => updateOpportunityStatus(selected.id, "LOST", DEMO_BUSINESS_ID));
  };

  const convert = () => {
    if (!selected) return;
    const leadId = crypto.randomUUID();
    const lead: Lead = {
      id: leadId,
      name: selected.name || "New opportunity",
      contact: selected.email || selected.phone || "No contact channel",
      service: selected.serviceIntent || "General enquiry",
      preferredTime: "",
      notes: `${selected.summary}\n\nAtlas source: ${selected.source.name}. ${selected.scoreExplanation}`,
      status: "QUALIFYING",
      score: selected.score,
      createdAt: new Date().toISOString(),
    };

    saveLead(lead);
    act("Opportunity converted into a lead.", () => convertOpportunityToLead(selected.id, DEMO_BUSINESS_ID, leadId));
  };

  const runMoreDiscovery = async () => {
    setDiscovering(true);
    setNotice(null);
    const result = await runDiscovery(
      { businessId: DEMO_BUSINESS_ID, query: search || "customer demand", limit: 3 },
      mockDiscoverySource,
    );
    setDiscovering(false);
    refresh();
    setNotice(`${result.opportunities.length} new opportunities processed from the synthetic source.`);
  };

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        <header className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-3 text-sm text-zinc-500">
              <Link href="/dashboard" className="transition hover:text-zinc-200">Atlas AI</Link>
              <span>/</span>
              <span>Opportunity Inbox</span>
            </div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Opportunities</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">
              Review the demand Atlas discovers before it enters your lead pipeline.
            </p>
          </div>
          <button
            onClick={runMoreDiscovery}
            disabled={discovering}
            className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-wait disabled:opacity-50"
          >
            {discovering ? "Discovering…" : "Run discovery →"}
          </button>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Opportunities" value={counts.total} detail="Discovered by Atlas" />
          <Metric label="High intent" value={counts.hot} detail="Score 80+" emphasis />
          <Metric label="Contactable" value={counts.contactable} detail="Approved for contact" />
          <Metric label="Qualified" value={counts.qualified} detail="Qualified or hot" />
        </section>

        {notice ? (
          <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">
            {notice}
          </div>
        ) : null}

        <section className="mt-8 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-sm text-zinc-500">Discovery feed</p>
                <h2 className="mt-1 text-2xl font-semibold">Review queue</h2>
              </div>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, location, service, source…"
                className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-white/20"
              />
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => setStatus(filter.value)}
                    className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      status === filter.value ? "border-white/20 bg-white text-zinc-950" : "border-white/10 text-zinc-500 hover:text-zinc-200"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-zinc-600">Loading opportunities…</div>
            ) : opportunities.length ? (
              <div className="mt-5 space-y-2">
                {opportunities.map((opportunity) => (
                  <button
                    key={opportunity.id}
                    onClick={() => setSelectedId(opportunity.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      selectedId === opportunity.id ? "border-white/20 bg-white/[0.07]" : "border-white/[0.07] bg-black/10 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-medium text-zinc-200">{opportunity.name || "Unidentified opportunity"}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${STATUS_TONE[opportunity.status]}`}>
                            {STATUS_LABELS[opportunity.status]}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-zinc-600">
                          {[opportunity.serviceIntent, opportunity.location, opportunity.source.name].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 text-lg font-semibold text-zinc-100">{opportunity.score}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-zinc-500">{opportunity.summary}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
                <p className="font-medium text-zinc-300">No matching opportunities</p>
                <p className="mt-2 text-sm text-zinc-600">Try another filter or run discovery again.</p>
              </div>
            )}
          </div>

          <OpportunityDetail
            opportunity={selected}
            onReview={review}
            onApprove={approve}
            onReject={reject}
            onConvert={convert}
          />
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>Atlas AI · RE-3 prototype · deterministic local discovery</span>
          <Link href="/dashboard" className="transition hover:text-zinc-300">Back to dashboard</Link>
        </footer>
      </div>
    </main>
  );
}

function Metric({ label, value, detail, emphasis = false }: { label: string; value: number; detail: string; emphasis?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className={`mt-4 text-3xl font-semibold tracking-tight ${emphasis ? "text-orange-300" : "text-zinc-100"}`}>{value}</p>
      <p className="mt-2 text-xs text-zinc-600">{detail}</p>
    </div>
  );
}

function OpportunityDetail({
  opportunity,
  onReview,
  onApprove,
  onReject,
  onConvert,
}: {
  opportunity: Opportunity | null;
  onReview: () => void;
  onApprove: () => void;
  onReject: () => void;
  onConvert: () => void;
}) {
  if (!opportunity) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-8 lg:min-h-[640px]">
        <div className="flex h-full min-h-[520px] items-center justify-center text-center">
          <div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-500">◎</div>
            <h2 className="mt-5 text-xl font-semibold">Select an opportunity</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-600">Atlas will show the evidence, scoring reasons, source, and next actions here.</p>
          </div>
        </div>
      </div>
    );
  }

  const blocked = ["DUPLICATE", "INVALID", "DO_NOT_CONTACT", "LOST", "CONVERTED"].includes(opportunity.status);
  const strongestSignals = [...opportunity.signals].sort((a, b) => b.score - a.score).slice(0, 4);

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
      <div className="flex items-start justify-between gap-5 border-b border-white/10 pb-6">
        <div>
          <p className="text-sm text-zinc-500">Opportunity detail</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">{opportunity.name || "Unidentified opportunity"}</h2>
          <p className="mt-2 text-sm text-zinc-500">{[opportunity.location, opportunity.serviceIntent].filter(Boolean).join(" · ") || "No profile details yet"}</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-600">Atlas score</p>
          <p className="mt-1 text-4xl font-semibold text-white">{opportunity.score}</p>
        </div>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <Info label="Status" value={STATUS_LABELS[opportunity.status]} />
        <Info label="Source" value={opportunity.source.name} />
        <Info label="Contactability" value={opportunity.contactability.replaceAll("_", " ")} />
        <Info label="Contact" value={opportunity.email || opportunity.phone || "Not available"} />
      </div>

      <section className="mt-7">
        <p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Why Atlas selected this</p>
        <p className="mt-3 text-sm leading-7 text-zinc-400">{opportunity.scoreExplanation}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {strongestSignals.map((signal) => (
            <div key={signal.type} className="rounded-2xl border border-white/[0.07] bg-black/10 p-3">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-zinc-400">{signal.type.replaceAll("_", " ")}</span>
                <span className="font-semibold text-zinc-200">{signal.score}</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-zinc-600">{signal.reason}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-7">
        <p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Evidence</p>
        <div className="mt-3 space-y-2">
          {opportunity.evidence.map((evidence) => (
            <div key={evidence.id} className="rounded-2xl border border-white/[0.07] bg-black/10 p-4">
              <p className="text-sm text-zinc-400">{evidence.summary}</p>
              <p className="mt-2 text-xs text-zinc-700">{evidence.kind.replaceAll("_", " ")} · {new Date(evidence.capturedAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-7 border-t border-white/10 pt-6">
        <p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Owner actions</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={onReview} disabled={blocked || opportunity.status !== "DISCOVERED"} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-30">Review</button>
          <button onClick={onApprove} disabled={blocked || !["DISCOVERED", "REVIEWED"].includes(opportunity.status)} className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/[0.14] disabled:cursor-not-allowed disabled:opacity-30">Approve</button>
          <button onClick={onConvert} disabled={blocked} className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-30">Convert to lead</button>
          <button onClick={onReject} disabled={blocked} className="rounded-xl border border-red-400/20 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-400/[0.06] disabled:cursor-not-allowed disabled:opacity-30">Reject</button>
        </div>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-4">
      <p className="text-xs text-zinc-600">{label}</p>
      <p className="mt-2 text-sm font-medium capitalize text-zinc-300">{value}</p>
    </div>
  );
}
