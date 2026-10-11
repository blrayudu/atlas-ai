"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  DISCOVERY_SCHEDULE_FREQUENCIES,
  DISCOVERY_SCHEDULE_STATUSES,
  executeScheduledDiscovery,
  listDiscoverySchedules,
  pauseDiscoverySchedule,
  saveDiscoverySchedule,
  disableDiscoverySchedule,
  mockDiscoverySource,
  cancelDiscoveryJob,
  listDiscoveryJobs,
  listDiscoveryJobEvents,
  getDiscoveryJobRetryDecision,
  isDiscoveryJobRetryDue,
  type DiscoveryJob,
  type DiscoveryJobEvent,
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
    maxSourcesPerRun: 1,
    maxCandidatesPerSource: 10,
    requireContactability: false,
  },
  runsToday: 0,
  maxRunsPerDay: 1,
};

export default function AcquisitionPage() {
  const [schedules, setSchedules] = useState<DiscoverySchedule[]>([]);
  const [jobs, setJobs] = useState<DiscoveryJob[]>([]);
  const [events, setEvents] = useState<DiscoveryJobEvent[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setSchedules(listDiscoverySchedules(DEMO_BUSINESS_ID));
    const nextJobs = listDiscoveryJobs(DEMO_BUSINESS_ID).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setJobs(nextJobs);
    setEvents(listDiscoveryJobEvents(DEMO_BUSINESS_ID).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }, []);

  useEffect(() => {
    const existing = listDiscoverySchedules(DEMO_BUSINESS_ID);
    if (existing.length === 0) saveDiscoverySchedule(DEFAULT_SCHEDULE);
    refresh();
  }, [refresh]);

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

  const cancel = (job: DiscoveryJob) => {
    setCancelling(job.id);
    cancelDiscoveryJob(job.id);
    setCancelling(null);
    setNotice("Discovery job cancelled.");
    refresh();
  };

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-7 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-600">Atlas AI / Revenue Engine</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight">Acquisition operations</h1>
            <p className="mt-3 max-w-2xl text-zinc-400">Control discovery schedules and inspect the durable job boundary behind every run.</p>
          </div>
          <div className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1.5 text-xs text-emerald-300">Tenant: demo-business</div>
        </header>

        {notice ? <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200">{notice}</div> : null}

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Metric label="Schedules" value={String(schedules.length)} />
          <Metric label="Queued / running" value={String(jobs.filter((job) => job.status === "QUEUED" || job.status === "RUNNING").length)} />
          <Metric label="Completed" value={String(jobs.filter((job) => job.status === "COMPLETED").length)} />
          <Metric label="Failed" value={String(jobs.filter((job) => job.status === "FAILED").length)} />
          <Metric label="Events" value={String(events.length)} />
        </section>

        <section className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="mb-4 flex items-end justify-between">
              <div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Control plane</p><h2 className="mt-2 text-2xl font-semibold">Discovery schedules</h2></div>
              <span className="text-xs text-zinc-600">Policy-bound execution</span>
            </div>
            <div className="space-y-4">
              {schedules.map((schedule) => (
                <article key={schedule.id} className="rounded-3xl border border-white/10 bg-white/[0.025] p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Schedule</p>
                      <h3 className="mt-2 text-xl font-semibold">{schedule.name}</h3>
                      <p className="mt-2 text-sm text-zinc-500">Query: {schedule.query || "No query"}</p>
                    </div>
                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{schedule.status}</span>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <Field label="Frequency"><select value={schedule.frequency} onChange={(event) => update(schedule, { frequency: event.target.value as DiscoveryScheduleFrequency })} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-zinc-200">{DISCOVERY_SCHEDULE_FREQUENCIES.map((frequency) => <option key={frequency} value={frequency}>{frequency}</option>)}</select></Field>
                    <Field label="Max runs / day"><input type="number" min={1} max={25} value={schedule.maxRunsPerDay ?? 1} onChange={(event) => update(schedule, { maxRunsPerDay: Math.max(1, Math.min(25, Number(event.target.value) || 1)) })} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-zinc-200" /></Field>
                    <Field label="Status"><select value={schedule.status} onChange={(event) => update(schedule, { status: event.target.value as DiscoveryScheduleStatus })} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-zinc-200">{DISCOVERY_SCHEDULE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></Field>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3 text-sm">
                    <Stat label="Runs today" value={String(schedule.runsToday)} />
                    <Stat label="Last run" value={schedule.lastRunAt ? new Date(schedule.lastRunAt).toLocaleString() : "Never"} />
                    <Stat label="Next run" value={schedule.nextRunAt ? new Date(schedule.nextRunAt).toLocaleString() : "Manual / not scheduled"} />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-5">
                    <button onClick={() => void runNow(schedule)} disabled={running === schedule.id || schedule.status !== "ACTIVE"} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-zinc-950 disabled:opacity-40">{running === schedule.id ? "Running…" : "Run now"}</button>
                    <button onClick={() => pause(schedule)} disabled={schedule.status !== "ACTIVE"} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 disabled:opacity-40">Pause</button>
                    <button onClick={() => disable(schedule)} disabled={schedule.status === "DISABLED"} className="rounded-xl border border-red-400/20 px-4 py-2 text-sm text-red-300 disabled:opacity-40">Disable</button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-end justify-between"><div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Durable execution</p><h2 className="mt-2 text-2xl font-semibold">Job queue</h2></div><span className="text-xs text-zinc-600">Retry policy: 3 attempts</span></div>
            <div className="space-y-3">
              {jobs.length === 0 ? <EmptyState text="No discovery jobs yet. Run a schedule to create the first job." /> : jobs.map((job) => <JobCard key={job.id} job={job} cancelling={cancelling === job.id} onCancel={cancel} />)}
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-6">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between"><div><p className="text-xs uppercase tracking-[0.2em] text-zinc-600">Observability</p><h2 className="mt-2 text-2xl font-semibold">Run activity</h2></div><span className="text-xs text-zinc-600">Tenant-scoped event stream</span></div>
          <div className="mt-5 divide-y divide-white/[0.07]">
            {events.length === 0 ? <EmptyState text="No job events recorded yet." /> : events.slice(0, 12).map((event) => <EventRow key={event.id} event={event} />)}
          </div>
        </section>
      </div>
    </main>
  );
}

function JobCard({ job, cancelling, onCancel }: { job: DiscoveryJob; cancelling: boolean; onCancel: (job: DiscoveryJob) => void }) {
  const retry = getDiscoveryJobRetryDecision(job);
  const due = isDiscoveryJobRetryDue(job);
  return <article className="rounded-2xl border border-white/[0.08] bg-black/10 p-5">
    <div className="flex items-start justify-between gap-4"><div><p className="font-medium text-zinc-200">{job.id.slice(0, 8)} · {job.scheduleId}</p><p className="mt-1 text-xs text-zinc-600">Created {new Date(job.createdAt).toLocaleString()}</p></div><StatusBadge status={job.status} /></div>
    <div className="mt-4 grid grid-cols-2 gap-3 text-xs"><Stat label="Attempts" value={String(job.attempts)} /><Stat label="Retry" value={job.retryAt ? new Date(job.retryAt).toLocaleString() : retry.retryable ? "Policy allows retry" : "Not retryable"} /></div>
    {job.error ? <p className="mt-3 rounded-xl border border-red-400/15 bg-red-400/[0.04] px-3 py-2 text-xs text-red-300">{job.error}</p> : null}
    <div className="mt-4 flex flex-wrap gap-2">
      {(job.status === "QUEUED" || job.status === "RUNNING") ? <button onClick={() => onCancel(job)} disabled={cancelling} className="rounded-xl border border-red-400/20 px-3 py-2 text-xs text-red-300 disabled:opacity-40">{cancelling ? "Cancelling…" : "Cancel job"}</button> : null}
      {job.status === "FAILED" ? <span className={`rounded-xl border px-3 py-2 text-xs ${due ? "border-emerald-400/20 text-emerald-300" : "border-white/10 text-zinc-500"}`}>{due ? "Retry is due" : retry.retryable ? `Retry scheduled in ${Math.ceil((retry.delayMs ?? 0) / 60000)}m` : "Retry limit reached"}</span> : null}
    </div>
  </article>;
}

function EventRow({ event }: { event: DiscoveryJobEvent }) {
  return <div className="flex gap-4 py-4"><div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-zinc-500" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium text-zinc-300">{event.status}</span><span className="text-xs text-zinc-600">attempt {event.attempt}</span><span className="text-xs text-zinc-700">{new Date(event.createdAt).toLocaleString()}</span></div><p className="mt-1 text-sm text-zinc-500">{event.detail ?? "No detail recorded."}</p></div></div>;
}

function StatusBadge({ status }: { status: DiscoveryJob["status"] }) {
  return <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-zinc-400">{status}</span>;
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"><p className="text-xs text-zinc-600">{label}</p><p className="mt-2 text-2xl font-semibold text-zinc-200">{value}</p></div>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block"><span className="mb-2 block text-xs text-zinc-600">{label}</span>{children}</label>; }
function Stat({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-3"><p className="text-[11px] text-zinc-600">{label}</p><p className="mt-1 text-xs text-zinc-300">{value}</p></div>; }
function EmptyState({ text }: { text: string }) { return <div className="rounded-2xl border border-dashed border-white/10 px-5 py-8 text-sm text-zinc-600">{text}</div>; }
