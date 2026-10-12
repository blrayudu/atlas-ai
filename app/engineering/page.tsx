import Link from "next/link";
import { getEngineeringStatus } from "@/lib/engineering/status";
import { getEngineeringLiveStatus } from "@/lib/engineering/runs/status";
import { defaultEngineeringRunStore } from "@/lib/engineering/runs/store";

const stageLabels = ["Inspect", "Plan", "Implement", "Validate", "Repair", "PR", "Gate", "Merge", "Verify"];

const statusClasses: Record<string, string> = {
  COMPLETED: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  RUNNING: "border-sky-400/20 bg-sky-400/10 text-sky-300",
  QUEUED: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  FAILED: "border-red-400/20 bg-red-400/10 text-red-300",
  BLOCKED: "border-red-400/20 bg-red-400/10 text-red-300",
  CANCELLED: "border-zinc-400/20 bg-zinc-400/10 text-zinc-300",
};

type EngineeringPageProps = { searchParams: Promise<{ runId?: string }> };

export default async function EngineeringPage({ searchParams }: EngineeringPageProps) {
  const status = getEngineeringStatus();
  const { runId } = await searchParams;
  const live = await getEngineeringLiveStatus(defaultEngineeringRunStore, runId);
  const current = status.current;

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-zinc-950">A</span><span className="font-semibold tracking-tight">Atlas AI</span></Link>
        <div className="flex items-center gap-5 text-sm text-zinc-400"><Link href="/dashboard" className="hover:text-white">Command center</Link><span className="text-white">Engineering</span></div>
      </nav>
      <section className="mx-auto max-w-7xl px-6 pb-16 pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div><p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">Engineering control center</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">See the work without asking.</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-400">A read-only view of the autonomous engineering queue, current task, verified state, and next approved milestone.</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-right"><div className="text-xs uppercase tracking-[0.16em] text-zinc-600">Overall queue progress</div><div className="mt-1 text-3xl font-semibold">{status.percent}%</div><div className="text-sm text-zinc-500">{status.completed} of {status.total} milestones completed</div></div>
        </div>

        <div className="mt-8 rounded-2xl border border-sky-400/20 bg-sky-400/5 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs uppercase tracking-[0.16em] text-sky-300/70">Live engineering run</p><h2 className="mt-2 text-xl font-semibold">{live.run ? `${live.run.taskId} · ${live.run.stage}` : "No active run selected"}</h2><p className="mt-2 text-sm text-zinc-500">{live.run ? `${live.run.status} · attempt ${live.run.attempt}` : "Open /engineering?runId=&lt;run-id&gt; to inspect a durable run and its audit events."}</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{live.events.length} audit events</span></div>
          {live.events.length > 0 && <div className="mt-5 space-y-2">{live.events.slice(-6).reverse().map((event) => <div key={event.id} className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm"><span className="font-medium">{event.stage}</span><span className="mx-2 text-zinc-600">·</span><span className="text-zinc-400">{event.event}</span>{event.message && <span className="ml-2 text-zinc-600">{event.message}</span>}</div>)}</div>}
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Current</p><h2 className="mt-3 text-xl font-semibold">{current ? `${current.milestone} · ${current.title}` : "No active task"}</h2><p className="mt-3 text-sm leading-6 text-zinc-500">{current?.scope ?? "The approved queue is currently clear."}</p>{current && <span className={`mt-5 inline-flex rounded-full border px-3 py-1 text-xs ${statusClasses[current.status] ?? statusClasses.CANCELLED}`}>{current.status}</span>}</article>
          <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Last verified</p><h2 className="mt-3 text-xl font-semibold">{status.lastVerifiedMilestone}</h2><p className="mt-3 break-all font-mono text-xs leading-5 text-zinc-500">{status.lastVerifiedCommit}</p><p className="mt-3 text-sm text-emerald-300">Merged and verified on main</p></article>
          <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-6"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Next approved task</p><h2 className="mt-3 text-xl font-semibold">{status.nextTask ? `${status.nextTask.milestone} · ${status.nextTask.title}` : "None"}</h2><p className="mt-3 text-sm leading-6 text-zinc-500">{status.nextTask?.scope ?? "No queued approved milestone."}</p></article>
        </div>

        <section className="mt-12 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Autonomous pipeline</p><h2 className="mt-2 text-2xl font-semibold">Inspect → Plan → Implement → Validate → Repair → PR → Gate → Merge → Verify</h2><div className="mt-8 grid gap-2 sm:grid-cols-3 lg:grid-cols-9">{stageLabels.map((stage, index) => <div key={stage} className="rounded-xl border border-white/10 bg-[#090a0c] px-3 py-4 text-center"><div className="text-[10px] text-zinc-700">0{index + 1}</div><div className="mt-2 text-xs font-medium text-zinc-300">{stage}</div></div>)}</div></section>

        <section className="mt-12"><p className="text-xs uppercase tracking-[0.16em] text-zinc-600">Milestone queue</p><h2 className="mt-2 text-2xl font-semibold">What Atlas is doing next</h2><div className="mt-5 overflow-hidden rounded-2xl border border-white/10">{status.tasks.map((task) => <div key={task.id} className="grid gap-3 border-b border-white/10 bg-white/[0.02] p-5 last:border-b-0 md:grid-cols-[90px_1fr_auto] md:items-center"><div className="font-mono text-sm text-zinc-500">{task.milestone}</div><div><div className="font-medium">{task.title}</div><div className="mt-1 text-sm text-zinc-600">Priority {task.priority} · Attempts {task.attempts}/{task.maxAttempts}</div></div><span className={`w-fit rounded-full border px-3 py-1 text-xs ${statusClasses[task.status] ?? statusClasses.CANCELLED}`}>{task.status}</span></div>)}</div></section>
        <p className="mt-10 text-xs leading-5 text-zinc-600">Live run visibility is backed by the engineering run-store boundary. The current default store is process-local until a persistent provider is configured; approval, CI, autonomous merge gates, and human-required safety boundaries remain enforced.</p>
      </section>
    </main>
  );
}
