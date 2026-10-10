"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  DISCOVERY_SCHEDULE_FREQUENCIES,
  DISCOVERY_SCHEDULE_STATUSES,
  executeScheduledDiscovery,
  listDiscoverySchedules,
  pauseDiscoverySchedule,
  saveDiscoverySchedule,
  disableDiscoverySchedule,
  mockDiscoverySource,
  type DiscoverySchedule,
  type DiscoveryScheduleFrequency,
  type DiscoveryScheduleStatus,
} from "@/lib/discovery";

const DEMO_BUSINESS_ID = "demo-business";

const DEFAULT_SCHEDULE: DiscoverySchedule = {
  id: "demo-acquisition-schedule",
  businessId: DEMO_BUSINESS_ID,
  name: "Daily opportunity discovery",
  status: "ACTIVE",
  frequency: "DAILY",
  query: "customer demand",
  policy: {
    enabledSourceIds: [mockDiscoverySource.id],
    maxCandidatesPerRun: 10,
    requireContactable: false,
  },
  runsToday: 0,
  maxRunsPerDay: 1,
};

export default function AcquisitionPage() {
  const [schedules, setSchedules] = useState<DiscoverySchedule[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);

  const refresh = () => setSchedules(listDiscoverySchedules(DEMO_BUSINESS_ID));

  useEffect(() => {
    let active = true;

    const boot = async () => {
      const existing = listDiscoverySchedules(DEMO_BUSINESS_ID);
      if (existing.length === 0) saveDiscoverySchedule(DEFAULT_SCHEDULE);
      await Promise.resolve();
      if (active) refresh();
    };

    void boot();
    return () => {
      active = false;
    };
  }, []);

  const update = (schedule: DiscoverySchedule, patch: Partial<DiscoverySchedule>) => {
    saveDiscoverySchedule({ ...schedule, ...patch });
    setNotice("Acquisition schedule updated.");
    refresh();
  };

  const runNow = async (schedule: DiscoverySchedule) => {
    setRunning(schedule.id);
    setNotice(null);
    const result = await executeScheduledDiscovery(schedule.id, [mockDiscoverySource]);
    setRunning(null);
    refresh();
    setNotice(result.skipped ? result.reason ?? "Schedule was skipped." : `${result.result?.opportunities.length ?? 0} opportunities retained.`);
  };

  const pause = (schedule: DiscoverySchedule) => {
    pauseDiscoverySchedule(schedule.id, DEMO_BUSINESS_ID);
    setNotice("Schedule paused. No acquisition will run while paused.");
    refresh();
  };

  const disable = (schedule: DiscoverySchedule) => {
    disableDiscoverySchedule(schedule.id, DEMO_BUSINESS_ID);
    setNotice("Schedule disabled.");
    refresh();
  };

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-5xl px-6 py-10 lg:px-8">
        <header className="border-b border-white/10 pb-8">
          <p className="text-sm text-zinc-500">Atlas AI / Revenue Engine</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Acquisition controls</h1>
          <p className="mt-3 max-w-2xl text-zinc-400">
            Control when Atlas discovers new opportunities. Discovery is bounded, tenant-scoped, and never sends outbound messages.
          </p>
        </header>

        {notice ? (
          <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">
            {notice}
          </div>
        ) : null}

        <section className="mt-8 space-y-4">
          {schedules.map((schedule) => (
            <article key={schedule.id} className="rounded-3xl border border-white/10 bg-white/[0.025] p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Schedule</p>
                  <h2 className="mt-2 text-2xl font-semibold">{schedule.name}</h2>
                  <p className="mt-2 text-sm text-zinc-500">Query: {schedule.query || "No query"}</p>
                </div>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{schedule.status}</span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <Field label="Frequency">
                  <select value={schedule.frequency} onChange={(event) => update(schedule, { frequency: event.target.value as DiscoveryScheduleFrequency })} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-zinc-200">
                    {DISCOVERY_SCHEDULE_FREQUENCIES.map((frequency) => <option key={frequency} value={frequency}>{frequency}</option>)}
                  </select>
                </Field>
                <Field label="Max runs / day">
                  <input type="number" min={1} max={25} value={schedule.maxRunsPerDay ?? 1} onChange={(event) => update(schedule, { maxRunsPerDay: Math.max(1, Math.min(25, Number(event.target.value) || 1)) })} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-zinc-200" />
                </Field>
                <Field label="Status">
                  <select value={schedule.status} onChange={(event) => update(schedule, { status: event.target.value as DiscoveryScheduleStatus })} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-zinc-200">
                    {DISCOVERY_SCHEDULE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </Field>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3 text-sm">
                <Stat label="Runs today" value={String(schedule.runsToday)} />
                <Stat label="Last run" value={schedule.lastRunAt ? new Date(schedule.lastRunAt).toLocaleString() : "Never"} />
                <Stat label="Next run" value={schedule.nextRunAt ? new Date(schedule.nextRunAt).toLocaleString() : "Manual / not scheduled"} />
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-5">
                <button onClick={() => void runNow(schedule)} disabled={running === schedule.id || schedule.status !== "ACTIVE"} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-950 disabled:opacity-40">{running === schedule.id ? "Running…" : "Run now"}</button>
                <button onClick={() => pause(schedule)} disabled={schedule.status !== "ACTIVE"} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 disabled:opacity-40">Pause</button>
                <button onClick={() => disable(schedule)} disabled={schedule.status === "DISABLED"} className="rounded-xl border border-red-400/20 px-4 py-2 text-sm text-red-300 disabled:opacity-40">Disable</button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-2 block text-xs text-zinc-600">{label}</span>{children}</label>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-4"><p className="text-xs text-zinc-600">{label}</p><p className="mt-2 text-zinc-300">{value}</p></div>;
}
