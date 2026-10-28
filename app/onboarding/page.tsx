import Link from "next/link";

import { getAuthenticatedUser, getCurrentBusiness } from "@/lib/auth/tenant";

export default async function OnboardingPage() {
  const user = await getAuthenticatedUser();
  const business = await getCurrentBusiness();

  if (!user) {
    return (
      <main className="min-h-screen bg-[#07080a] px-6 py-16 text-zinc-100">
        <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/[0.025] p-8">
          <p className="text-sm font-medium text-cyan-400">Atlas AI</p>
          <h1 className="mt-2 text-3xl font-semibold">Sign in to continue</h1>
          <p className="mt-3 text-sm text-zinc-400">Your onboarding workspace is available after authentication.</p>
          <Link href="/login?next=/onboarding" className="mt-7 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950">Sign in</Link>
        </div>
      </main>
    );
  }

  if (!business) {
    return (
      <main className="min-h-screen bg-[#07080a] px-6 py-16 text-zinc-100">
        <div className="mx-auto max-w-xl rounded-3xl border border-amber-400/20 bg-amber-400/[0.04] p-8">
          <p className="text-sm font-medium text-amber-300">Workspace setup</p>
          <h1 className="mt-2 text-3xl font-semibold">Your workspace is not ready yet</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">Atlas could not find a business workspace for this account. Complete workspace creation before connecting production sources.</p>
          <Link href="/dashboard" className="mt-7 inline-flex rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-zinc-200">Continue to Atlas</Link>
        </div>
      </main>
    );
  }

  const steps = [
    {
      number: "01",
      title: "Configure your workspace",
      detail: `${business.business_name} is connected to your Atlas account. Confirm the business profile before connecting sources.`,
      status: "Current",
      href: "/workspace",
      action: "Set up workspace",
    },
    {
      number: "02",
      title: "Connect a revenue source",
      detail: "Add an approved discovery source so Atlas can start building your production opportunity pipeline.",
      status: "Next",
      href: "/sources",
      action: "Set up sources",
    },
    {
      number: "03",
      title: "Open your command center",
      detail: "Once your workspace is configured, monitor opportunities, leads, appointments, customers, and revenue in one place.",
      status: "Next",
      href: "/dashboard",
      action: "Open command center",
    },
  ];

  return (
    <main className="min-h-screen bg-[#07080a] text-zinc-100">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-600">Atlas AI · onboarding</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome to {business.business_name}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Your Atlas workspace is ready. Follow these three steps to move from account creation into the production revenue engine.</p>
          </div>
          <Link href="/" className="hidden text-sm text-zinc-500 hover:text-zinc-200 sm:block">Atlas AI</Link>
        </header>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-3xl border border-cyan-400/20 bg-cyan-400/[0.04] p-7 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-cyan-300">Step 1 of 3</p>
                <h2 className="mt-2 text-2xl font-semibold">Configure your workspace</h2>
              </div>
              <span className="rounded-full border border-cyan-400/20 px-3 py-1 text-xs text-cyan-300">Current</span>
            </div>
            <div className="mt-7 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3"><span className="text-zinc-500">Business</span><span className="font-medium text-zinc-200">{business.business_name}</span></div>
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3"><span className="text-zinc-500">Email</span><span className="max-w-[65%] truncate text-zinc-300">{business.email || user.email || "Not set"}</span></div>
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3"><span className="text-zinc-500">Timezone</span><span className="text-zinc-300">{business.timezone}</span></div>
            </div>
            <Link href="/workspace" className="mt-7 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Configure workspace →</Link>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-7 sm:p-8">
            <p className="text-sm text-zinc-500">What happens next</p>
            <h2 className="mt-2 text-2xl font-semibold">Get Atlas working for you</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">After your workspace profile is confirmed, connect an approved source. Atlas will then surface production opportunities that can move through qualification, conversations, appointments, customers, and revenue.</p>
            <Link href="/workspace" className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">Continue setup →</Link>
            <Link href="/dashboard" className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-zinc-300 hover:bg-white/[0.04]">Skip for now</Link>
          </div>
        </section>

        <section className="mt-5 grid gap-3 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.number} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex items-center justify-between"><span className="text-xs font-medium tracking-[0.15em] text-zinc-600">{step.number}</span><span className="text-xs text-zinc-500">{step.status}</span></div>
              <h3 className="mt-4 font-semibold text-zinc-200">{step.title}</h3>
              <p className="mt-2 min-h-16 text-sm leading-5 text-zinc-500">{step.detail}</p>
              <Link href={step.href} className="mt-4 inline-flex text-sm font-semibold text-zinc-300 hover:text-white">{step.action} →</Link>
            </div>
          ))}
        </section>

        <footer className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>Atlas AI · first-time setup</span>
          <div className="flex gap-4"><Link href="/workspace" className="hover:text-zinc-300">Workspace</Link><Link href="/dashboard" className="hover:text-zinc-300">Command center</Link></div>
        </footer>
      </div>
    </main>
  );
}
