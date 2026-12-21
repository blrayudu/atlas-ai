"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { OpportunityProfile } from "./opportunity-profile";

type Workspace = {
  id: string;
  businessName: string;
  industry: string;
  website: string;
  phone: string;
  email: string;
  timezone: string;
};

const initialWorkspace: Workspace = {
  id: "",
  businessName: "",
  industry: "",
  website: "",
  phone: "",
  email: "",
  timezone: "Asia/Kolkata",
};

export default function WorkspacePage() {
  const [workspace, setWorkspace] = useState<Workspace>(initialWorkspace);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/workspace")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Unable to load workspace");
        setWorkspace(payload.workspace);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load workspace"))
      .finally(() => setLoading(false));
  }, []);

  const update = (key: keyof Workspace, value: string) => {
    setMessage("");
    setError("");
    setWorkspace((current) => ({ ...current, [key]: value }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workspace),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to save workspace");
      setWorkspace(payload.workspace);
      setMessage("Workspace saved successfully.");
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Unable to save workspace");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07080a] px-5 py-8 text-zinc-100 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-7">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-400">Atlas AI · workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Set up your business</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Your workspace identity and opportunity profile help Atlas understand what your business can deliver and which commercial opportunities are relevant.</p>
          </div>
          <Link href="/onboarding" className="text-sm text-zinc-500 hover:text-zinc-200">← Onboarding</Link>
        </header>

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-8 text-sm text-zinc-500">Loading workspace…</div>
        ) : (
          <>
            <form onSubmit={save} className="space-y-6">
              <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
                <div className="mb-6">
                  <p className="text-sm font-medium text-zinc-200">Workspace identity</p>
                  <p className="mt-1 text-sm text-zinc-500">These existing business details are stored in your authenticated Atlas workspace.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Business name" value={workspace.businessName} required onChange={(value) => update("businessName", value)} />
                  <Field label="Industry" value={workspace.industry} onChange={(value) => update("industry", value)} placeholder="e.g. Creative services" />
                  <Field label="Website" value={workspace.website} onChange={(value) => update("website", value)} placeholder="https://example.com" />
                  <Field label="Phone" value={workspace.phone} onChange={(value) => update("phone", value)} />
                  <Field label="Business email" value={workspace.email} onChange={(value) => update("email", value)} type="email" />
                  <Field label="Timezone" value={workspace.timezone} required onChange={(value) => update("timezone", value)} placeholder="Asia/Kolkata" />
                </div>
              </section>

              {(error || message) && (
                <div className={"rounded-2xl border px-4 py-3 text-sm " + (error ? "border-red-400/20 bg-red-400/[0.04] text-red-300" : "border-emerald-400/20 bg-emerald-400/[0.04] text-emerald-300")} role="status">
                  {error || message}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Link href="/sources" className="text-sm font-medium text-zinc-400 hover:text-zinc-200">Continue to source setup →</Link>
                <button disabled={saving} type="submit" className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Saving…" : "Save workspace identity"}</button>
              </div>
            </form>

            <OpportunityProfile businessId={workspace.id} />

            <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-sm font-medium text-zinc-200">Prototype boundary</p>
              <p className="mt-2 text-sm leading-6 text-zinc-500">The opportunity profile currently saves in this browser only. It does not trigger discovery, contact buyers, send messages, or consume credits. Cloud persistence and shared multi-customer matching are later milestones.</p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; required?: boolean }) {
  return (
    <label className="space-y-2 text-sm">
      <span className="text-zinc-400">{label}{required ? " *" : ""}</span>
      <input required={required} type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#07080a] px-4 py-3 text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-cyan-400" />
    </label>
  );
}
