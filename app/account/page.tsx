import Link from "next/link";

import { requireCurrentBusiness } from "@/lib/auth/tenant";

export default async function AccountPage() {
  const [business, user] = await Promise.all([
    requireCurrentBusiness(),
    (async () => {
      const { getAuthenticatedUser } = await import("@/lib/auth/tenant");
      return getAuthenticatedUser();
    })(),
  ]);

  const displayName =
    typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : user?.email?.split("@")[0] || "Account owner";

  return (
    <main className="min-h-screen bg-[#07080a] px-5 py-8 text-zinc-100 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-400">Atlas AI · account</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Account & team</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
              Manage the signed-in account and understand who owns this Atlas workspace.
            </p>
          </div>
          <Link href="/settings" className="text-sm text-zinc-500 hover:text-zinc-200">Settings →</Link>
        </header>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">Signed-in account</p>
            <h2 className="mt-2 text-xl font-semibold">{displayName}</h2>
            <p className="mt-1 text-sm text-zinc-400">{user?.email ?? "Authenticated Atlas account"}</p>
            <div className="mt-6 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.035] p-4">
              <p className="text-sm font-medium text-emerald-200">Authenticated</p>
              <p className="mt-1 text-xs leading-5 text-zinc-500">Account access is resolved from the current Supabase session. Tenant-owned data remains scoped to the current workspace.</p>
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">Team</p>
            <h2 className="mt-2 text-xl font-semibold">Workspace owner</h2>
            <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/10 p-4">
              <div>
                <p className="font-medium text-zinc-200">{displayName}</p>
                <p className="mt-1 text-xs text-zinc-500">{user?.email ?? "Signed-in owner"}</p>
              </div>
              <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">Owner</span>
            </div>
            <p className="mt-4 text-xs leading-5 text-zinc-600">Team invitations and member roles are intentionally not enabled until Atlas has a production membership model. This surface does not invent or bypass that authorization boundary.</p>
          </section>
        </div>

        <section className="mt-5 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-600">Current workspace</p>
              <h2 className="mt-2 text-xl font-semibold">{business.business_name}</h2>
              <p className="mt-1 text-sm text-zinc-500">{business.industry || "Business profile"} · {business.timezone}</p>
            </div>
            <Link href="/workspace" className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/[0.06]">Manage workspace</Link>
          </div>
        </section>

        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          <SettingLink href="/workspace" title="Workspace" detail="Business identity and tenant profile" />
          <SettingLink href="/sources" title="Sources" detail="Connected discovery sources" />
          <SettingLink href="/settings" title="AI settings" detail="Receptionist and qualification configuration" />
        </section>
      </div>
    </main>
  );
}

function SettingLink({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <Link href={href} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 transition hover:border-white/20 hover:bg-white/[0.04]">
      <p className="font-medium text-zinc-200">{title}</p>
      <p className="mt-1 text-xs leading-5 text-zinc-500">{detail}</p>
      <span className="mt-4 inline-flex text-xs font-semibold text-zinc-400">Open →</span>
    </Link>
  );
}
