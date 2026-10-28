"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Stage = "OPPORTUNITY" | "LEAD" | "CONVERSATION" | "APPOINTMENT" | "CUSTOMER" | "REVENUE";
type Item = { id: string; stage: Stage; occurredAt: string; leadId?: string; customerId?: string; appointmentId?: string; opportunityId?: string; status?: string; channel?: string; amount?: number; currency?: string; source?: string };
type Lifecycle = { stages: Record<Lowercase<Stage>, number>; totals: { grossRevenue: number; refunds: number; netRevenue: number }; items: Item[] };

const stages: Stage[] = ["OPPORTUNITY", "LEAD", "CONVERSATION", "APPOINTMENT", "CUSTOMER", "REVENUE"];
const labels: Record<Stage, string> = { OPPORTUNITY: "Opportunity", LEAD: "Lead", CONVERSATION: "Conversation", APPOINTMENT: "Appointment", CUSTOMER: "Customer", REVENUE: "Revenue" };

export default function RevenueLifecyclePage() {
  const [data, setData] = useState<Lifecycle | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/revenue/lifecycle", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json()) as Lifecycle & { error?: string };
        if (!response.ok) throw new Error(body.error ?? "Unable to load lifecycle.");
        setData(body);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load lifecycle."));
  }, []);

  const money = (amount: number, currency = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div><Link href="/revenue" className="text-sm text-zinc-500 hover:text-zinc-200">← Revenue</Link><h1 className="mt-3 text-4xl font-semibold tracking-tight">Unified revenue lifecycle</h1><p className="mt-2 max-w-2xl text-zinc-400">One production timeline across Opportunity → Lead → Conversation → Appointment → Customer → Revenue.</p></div>
          <Link href="/revenue" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/[0.05]">Revenue outcomes</Link>
        </header>

        {error ? <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</div> : null}

        <section className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {stages.map((stage) => <div key={stage} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><p className="text-xs uppercase tracking-[0.12em] text-zinc-600">{labels[stage]}</p><p className="mt-3 text-2xl font-semibold">{data?.stages[stage.toLowerCase() as keyof Lifecycle["stages"]] ?? "—"}</p></div>)}
        </section>

        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          <Metric label="Gross revenue" value={data ? money(data.totals.grossRevenue) : "—"} />
          <Metric label="Refunds" value={data ? money(data.totals.refunds) : "—"} />
          <Metric label="Net revenue" value={data ? money(data.totals.netRevenue) : "—"} />
        </section>

        <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
          <div><p className="text-sm text-zinc-500">Production timeline</p><h2 className="mt-2 text-2xl font-semibold">Every lifecycle stage in one view</h2></div>
          <div className="mt-7 space-y-3">
            {data?.items.length ? data.items.map((item) => <div key={`${item.stage}-${item.id}`} className="grid gap-3 rounded-2xl border border-white/[0.07] bg-black/10 p-4 md:grid-cols-[150px_1fr_auto] md:items-center"><div><span className="inline-flex rounded-full border border-white/10 px-2.5 py-1 text-xs text-zinc-400">{labels[item.stage]}</span><p className="mt-2 text-xs text-zinc-600">{new Date(item.occurredAt).toLocaleString("en-IN")}</p></div><div><p className="text-sm font-medium text-zinc-200">{item.status || item.channel || item.source || "Lifecycle event"}</p><p className="mt-1 text-xs text-zinc-600">{item.customerId ? `Customer ${item.customerId}` : item.leadId ? `Lead ${item.leadId}` : item.opportunityId ? `Opportunity ${item.opportunityId}` : item.appointmentId ? `Appointment ${item.appointmentId}` : "Production record"}</p></div><div className="text-right text-sm font-semibold text-zinc-200">{item.amount ? money(item.amount, item.currency || "INR") : ""}</div></div>) : <div className="rounded-2xl border border-dashed border-white/10 px-5 py-12 text-center text-sm text-zinc-600">{data ? "No lifecycle records yet." : "Loading production lifecycle…"}</div>}
          </div>
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><p className="text-sm text-zinc-500">{label}</p><p className="mt-3 text-2xl font-semibold">{value}</p></div>; }
