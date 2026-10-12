import Link from "next/link";

const capabilities = [
  { number: "01", title: "Discover opportunities", description: "Run controlled discovery across approved sources and bring promising opportunities into one pipeline." },
  { number: "02", title: "Prioritize with context", description: "Atlas scores fit and intent deterministically so the strongest opportunities rise to the top." },
  { number: "03", title: "Move work forward", description: "Track qualification, follow-up readiness, appointments, customers, and revenue from one command center." },
];

const stages = ["Discovery", "Qualification", "Engagement", "Appointment", "Customer", "Revenue"];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#07080a] text-zinc-100">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Atlas AI home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-zinc-950">A</span>
          <span className="text-lg font-semibold tracking-tight">Atlas AI</span>
        </Link>
        <div className="hidden items-center gap-8 text-sm text-zinc-400 md:flex">
          <a className="transition hover:text-white" href="#how-it-works">How it works</a>
          <a className="transition hover:text-white" href="#pipeline">Pipeline</a>
          <Link className="transition hover:text-white" href="/engineering">Engineering</Link>
          <Link className="transition hover:text-white" href="/pricing">Pricing</Link>
        </div>
        <Link href="/dashboard" className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200">
          Open command center
        </Link>
      </nav>

      <section className="relative mx-auto max-w-7xl px-6 pb-24 pt-20 lg:px-8 lg:pb-32 lg:pt-28">
        <div className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-white/[0.04] blur-3xl" />
        <div className="relative max-w-5xl">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Autonomous acquisition command center
          </div>
          <h1 className="max-w-5xl text-5xl font-semibold leading-[0.98] tracking-[-0.045em] sm:text-7xl lg:text-8xl">
            Find better opportunities. <span className="text-zinc-500">Move faster.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-8 text-zinc-400 sm:text-xl">
            Atlas brings discovery, qualification, prioritization, follow-up readiness, appointments, customers, and revenue into one controlled workflow for freelance and service businesses.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="rounded-xl bg-white px-6 py-3.5 text-center font-semibold text-zinc-950 transition hover:-translate-y-0.5 hover:bg-zinc-200">
              Open command center →
            </Link>
            <a href="#how-it-works" className="rounded-xl border border-white/10 bg-white/[0.02] px-6 py-3.5 text-center font-semibold text-zinc-200 transition hover:bg-white/[0.06]">
              See how Atlas works
            </a>
          </div>
        </div>

        <div className="mt-20 grid gap-3 sm:grid-cols-3">
          {stages.map((stage, index) => (
            <div key={stage} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-4 text-sm">
              <span className="text-xs text-zinc-600">0{index + 1}</span>
              <span className="text-zinc-300">{stage}</span>
              {index < stages.length - 1 && <span className="ml-auto hidden text-zinc-700 sm:block">→</span>}
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="border-y border-white/10 bg-white/[0.015]">
        <div className="mx-auto max-w-7xl px-6 py-24 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">The acquisition loop</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">From opportunity to revenue.</h2>
            <p className="mt-5 text-lg leading-8 text-zinc-400">The product is built as a controlled pipeline, not an unrestricted outreach bot.</p>
          </div>
          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-3">
            {capabilities.map((capability) => (
              <article key={capability.number} className="bg-[#090a0c] p-8 lg:p-10">
                <span className="text-sm text-zinc-600">{capability.number}</span>
                <h3 className="mt-16 text-2xl font-semibold">{capability.title}</h3>
                <p className="mt-4 leading-7 text-zinc-500">{capability.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="pipeline" className="mx-auto max-w-7xl px-6 py-24 lg:px-8 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">Built for focused growth</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">One system for the whole journey.</h2>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <div className="grid gap-3 sm:grid-cols-2">
              {["Freelance services", "Creative agencies", "Consultants", "Local service businesses"].map((useCase) => (
                <div key={useCase} className="rounded-2xl border border-white/10 bg-[#090a0c] p-5 text-lg font-medium text-zinc-200">{useCase}</div>
              ))}
            </div>
            <p className="mt-6 text-sm leading-6 text-zinc-500">Atlas keeps tenant boundaries, contactability, policy decisions, retries, and auditability at the core of automation.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-8 lg:pb-32">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_55%)]" />
          <div className="relative mx-auto max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">Engineering visibility</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">See what Atlas is building.</h2>
            <p className="mt-5 text-lg leading-8 text-zinc-400">Track the autonomous engineering queue, current milestone, verified state, and next approved task without asking for a status update.</p>
            <Link href="/engineering" className="mt-8 inline-flex rounded-xl bg-white px-6 py-3.5 font-semibold text-zinc-950 transition hover:bg-zinc-200">Open engineering →</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>© 2026 Atlas AI. Autonomous acquisition, with control.</div>
          <div className="flex gap-5">
            <Link className="transition hover:text-zinc-200" href="/pricing">Pricing</Link>
            <Link className="transition hover:text-zinc-200" href="/dashboard">Command center</Link>
            <Link className="transition hover:text-zinc-200" href="/engineering">Engineering</Link>
            <Link className="transition hover:text-zinc-200" href="/demo">Demo</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
