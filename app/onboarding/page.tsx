import Link from "next/link";

import { getAuthenticatedUser, getCurrentBusiness } from "@/lib/auth/tenant";
import { listProductionSources } from "@/lib/infrastructure/supabase/sources";
import { getProfileCompleteness } from "@/lib/profiles/customer-profile.mjs";
import { buildOnboardingProfile } from "@/lib/profiles/profile-request.mjs";
import {
  ProfileStorageUnavailableError,
  getCustomerProfileForBusiness,
  upsertCustomerProfileForBusiness,
} from "@/lib/profiles/server-repository";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { OpportunityProfile } from "../workspace/opportunity-profile";

// Per-user page (auth + tenant profile): never prerender.
export const dynamic = "force-dynamic";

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

  // Ensure the workspace ends onboarding with a persisted customer profile:
  // create the initial row (seeded only with known workspace facts) if none
  // exists yet. If profile storage is unavailable (no Supabase env or the
  // customer_profiles migration is not applied), say so honestly and let the
  // editor below fall back to labelled browser storage.
  let profileStored = false;
  let profileCompleteness = 0;
  let profileStorageAvailable = hasSupabaseEnv();
  if (profileStorageAvailable) {
    try {
      let profile = await getCustomerProfileForBusiness(business.id);
      if (!profile) {
        profile = await upsertCustomerProfileForBusiness(
          business.id,
          buildOnboardingProfile(business),
        );
      }
      profileStored = true;
      profileCompleteness = getProfileCompleteness(profile).percentage;
    } catch (error) {
      if (!(error instanceof ProfileStorageUnavailableError)) throw error;
      profileStorageAvailable = false;
    }
  }

  const sources = await listProductionSources(business.id);
  const hasSource = sources.length > 0;
  const hasEnabledSource = sources.some((source) => source.enabled && source.status === "READY");

  const steps = [
    {
      number: "01",
      title: "Tell Atlas what you can deliver",
      detail: profileStored
        ? `Your opportunity profile is saved to this workspace (${profileCompleteness}% complete). Add your offerings, service areas and ideal customer below so Atlas can match opportunities to you.`
        : "Profile storage is not available yet, so your opportunity profile will be saved in this browser only until workspace sync is enabled. Complete it below either way.",
      status: profileStored && profileCompleteness >= 50 ? "Complete" : "Current",
      href: "#opportunity-profile",
      action: "Complete profile",
    },
    {
      number: "02",
      title: "Connect a revenue source",
      detail: hasEnabledSource
        ? "A production discovery source is enabled and ready. You can add more sources or adjust its guardrails."
        : hasSource
          ? "A source has been configured. Enable a READY source when you are ready to allow production discovery runs."
          : "Add an approved discovery source so Atlas can start building your production opportunity pipeline.",
      status: hasEnabledSource ? "Complete" : "Current",
      href: "/sources",
      action: hasEnabledSource ? "Manage sources" : "Connect source",
    },
    {
      number: "03",
      title: "Open your command center",
      detail: "Once your workspace and source setup are ready, monitor opportunities, leads, appointments, customers, and revenue in one place.",
      status: hasEnabledSource ? "Next" : "Locked until source setup",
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
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Your Atlas workspace is ready. Complete your opportunity profile, connect a source, then open your command center.</p>
          </div>
          <Link href="/" className="hidden text-sm text-zinc-500 hover:text-zinc-200 sm:block">Atlas AI</Link>
        </header>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-3xl border border-cyan-400/20 bg-cyan-400/[0.04] p-7 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-cyan-300">Step {hasEnabledSource ? "3" : "2"} of 3</p>
                <h2 className="mt-2 text-2xl font-semibold">{hasEnabledSource ? "Source setup is ready" : "Connect your first source"}</h2>
              </div>
              <span className="rounded-full border border-cyan-400/20 px-3 py-1 text-xs text-cyan-300">{hasEnabledSource ? "Ready" : "Current"}</span>
            </div>
            <div className="mt-7 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3"><span className="text-zinc-500">Business</span><span className="font-medium text-zinc-200">{business.business_name}</span></div>
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3"><span className="text-zinc-500">Sources configured</span><span className="text-zinc-300">{sources.length}</span></div>
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 px-4 py-3"><span className="text-zinc-500">Production discovery</span><span className={hasEnabledSource ? "text-emerald-300" : "text-amber-300"}>{hasEnabledSource ? "Ready" : "Not enabled"}</span></div>
            </div>
            <Link href={hasEnabledSource ? "/dashboard" : "/sources"} className="mt-7 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200">{hasEnabledSource ? "Open command center →" : "Connect source →"}</Link>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-7 sm:p-8">
            <p className="text-sm text-zinc-500">Production boundary</p>
            <h2 className="mt-2 text-2xl font-semibold">Approved sources only</h2>
            <p className="mt-3 text-sm leading-6 text-zinc-400">Atlas connects through bounded source adapters. Provider credentials stay server-side, sources are tenant-scoped, and discovery remains disabled until you explicitly enable a source.</p>
            <Link href="/sources" className="mt-7 inline-flex w-full items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-zinc-300 hover:bg-white/[0.04]">Manage source connections →</Link>
          </div>
        </section>

        <div id="opportunity-profile" className="mt-5 scroll-mt-6">
          {!profileStorageAvailable && (
            <p className="mb-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] px-4 py-3 text-sm text-amber-200" role="status">
              Workspace profile storage is not available yet — anything you save below stays in this browser only and is not yet shared across devices.
            </p>
          )}
          <OpportunityProfile businessId={business.id} />
        </div>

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
          <div className="flex gap-4"><Link href="/workspace" className="hover:text-zinc-300">Workspace</Link><Link href="/sources" className="hover:text-zinc-300">Sources</Link><Link href="/dashboard" className="hover:text-zinc-300">Command center</Link></div>
        </footer>
      </div>
    </main>
  );
}
