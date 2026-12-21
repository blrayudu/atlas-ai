"use client";

import { useEffect, useState } from "react";

import {
  CUSTOMER_TYPES,
  CUSTOMER_TYPE_LABELS,
  createEmptyCustomerProfile,
  getProfileCompleteness,
  normalizeCustomerProfile,
} from "@/lib/profiles/customer-profile.mjs";
import type { CustomerProfile, CustomerType } from "@/lib/profiles/customer-profile.mjs";
import { getCustomerProfile, saveCustomerProfile } from "@/lib/profiles/repository";

export function OpportunityProfile({ businessId }: { businessId: string }) {
  const [profile, setProfile] = useState<CustomerProfile>(() => createEmptyCustomerProfile(businessId));
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // "server" once the Supabase-backed profile loads/saves; "browser" when we
  // honestly fall back to localStorage (no env, migration not applied, offline).
  const [storageSource, setStorageSource] = useState<"server" | "browser">("browser");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/workspace/profile", { cache: "no-store" });
        if (response.ok) {
          const data = (await response.json()) as { profile?: CustomerProfile; stored?: boolean };
          if (!cancelled && data.profile) {
            if (data.stored) {
              const serverProfile = normalizeCustomerProfile(data.profile, businessId);
              const browserProfile = getCustomerProfile(businessId);
              // Onboarding may have created an initial (near-empty) synced
              // profile; never hide a richer unsynced browser copy behind it.
              if (
                getProfileCompleteness(browserProfile).completed >
                getProfileCompleteness(serverProfile).completed
              ) {
                setProfile(browserProfile);
              } else {
                setProfile(serverProfile);
                setStorageSource("server");
              }
            } else {
              // Nothing synced yet: keep any browser copy visible so existing
              // prototype data is not lost; next save will sync it.
              setProfile(getCustomerProfile(businessId));
            }
            setReady(true);
            return;
          }
        }
      } catch {
        // Network failure: fall through to browser storage.
      }
      if (!cancelled) {
        setProfile(getCustomerProfile(businessId));
        setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const update = (key: keyof CustomerProfile, value: string | string[] | CustomerType) => {
    setMessage("");
    setError("");
    setProfile((current) => normalizeCustomerProfile({ ...current, [key]: value }, businessId));
  };

  const updatePricing = (key: "minimum" | "maximum" | "currency", value: string) => {
    setMessage("");
    setError("");
    setProfile((current) => normalizeCustomerProfile({
      ...current,
      pricing: {
        ...current.pricing,
        [key]: key === "currency" ? value : value === "" ? null : Number(value),
      },
    }, businessId));
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/workspace/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const data = (await response.json().catch(() => null)) as
        | { profile?: CustomerProfile; error?: string }
        | null;
      if (response.ok && data?.profile) {
        setProfile(normalizeCustomerProfile(data.profile, businessId));
        setStorageSource("server");
        // Keep a browser copy as an offline cache of the synced profile.
        saveCustomerProfile(businessId, data.profile);
        setMessage("Opportunity profile saved to your workspace.");
        return;
      }
      if (response.status === 400) {
        setError(data?.error || "Please check the profile details and try again.");
        return;
      }
      // 401/503/etc: server storage unavailable — fall back honestly below.
    } catch {
      // Offline: fall back to browser storage below.
    } finally {
      setSaving(false);
    }

    const result = saveCustomerProfile(businessId, profile);
    if (!result.profile) {
      setError(result.errors.join(" "));
      return;
    }
    setProfile(result.profile);
    setStorageSource("browser");
    setMessage(
      "Saved in this browser only — workspace sync is not available yet, so this profile is not yet shared across devices.",
    );
  };

  const completeness = getProfileCompleteness(profile);

  return (
    <section className="rounded-3xl border border-cyan-400/20 bg-cyan-400/[0.035] p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-cyan-200">Atlas opportunity intelligence</p>
          <h2 className="mt-2 text-2xl font-semibold text-zinc-100">What can your business deliver?</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Tell Atlas what you offer, who you serve and where you can work. These details will become the basis for matching opportunities to your capabilities.
          </p>
        </div>
        <div className="min-w-28 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-xs text-zinc-500">Profile readiness</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-100">{completeness.percentage}%</p>
          <p className="text-xs text-zinc-500">{completeness.completed} of {completeness.total} details</p>
        </div>
      </div>

      {!ready ? (
        <p className="mt-6 text-sm text-zinc-500">Loading opportunity profile…</p>
      ) : (
        <form onSubmit={save} className="mt-7 space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span className="text-zinc-400">What type of customer are you?</span>
              <select value={profile.customerType} onChange={(event) => update("customerType", event.target.value as CustomerType)} className="w-full rounded-2xl border border-white/10 bg-[#07080a] px-4 py-3 text-zinc-100 outline-none focus:border-cyan-400">
                {CUSTOMER_TYPES.map((type) => <option key={type} value={type}>{CUSTOMER_TYPE_LABELS[type]}</option>)}
              </select>
            </label>
            <Field label="Capacity" value={profile.capacity} onChange={(value) => update("capacity", value)} placeholder="e.g. 3 projects per month / 10,000 units" />
            <Field label="Availability" value={profile.availability} onChange={(value) => update("availability", value)} placeholder="e.g. Available immediately / 30-day lead time" />
            <Field label="Ideal customer" value={profile.idealCustomer} onChange={(value) => update("idealCustomer", value)} placeholder="e.g. Growing D2C brands, hospitals, manufacturers" />
          </div>

          <TextArea label="Business summary" value={profile.summary} onChange={(value) => update("summary", value)} placeholder="Describe your business, capabilities, experience and what makes your offering different." />
          <TextArea label="Products and services offered" value={profile.offerings.join("\n")} onChange={(value) => update("offerings", value.split(/[\n,;]+/))} placeholder={"Video editing\nMotion graphics\nProduct photography"} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextArea label="Industries served" value={profile.industries.join("\n")} onChange={(value) => update("industries", value.split(/[\n,;]+/))} placeholder={"Healthcare\nRetail\nTechnology"} />
            <TextArea label="Service areas / markets" value={profile.serviceAreas.join("\n")} onChange={(value) => update("serviceAreas", value.split(/[\n,;]+/))} placeholder={"Remote / worldwide\nIndia\nUnited Kingdom"} />
            <TextArea label="Customer segments" value={profile.customerSegments.join("\n")} onChange={(value) => update("customerSegments", value.split(/[\n,;]+/))} placeholder={"Startups\nSMBs\nEnterprise teams"} />
            <TextArea label="Business goals" value={profile.goals.join("\n")} onChange={(value) => update("goals", value.split(/[\n,;]+/))} placeholder={"Find recurring clients\nWin supplier contracts\nExpand into new markets"} />
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/15 p-5">
            <p className="text-sm font-medium text-zinc-200">Commercial fit (optional)</p>
            <p className="mt-1 text-xs leading-5 text-zinc-500">Enter a currency and pricing range only when you know it. Atlas never guesses currency from your location or language.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Minimum price" type="number" value={profile.pricing.minimum?.toString() ?? ""} onChange={(value) => updatePricing("minimum", value)} placeholder="Optional" />
              <Field label="Maximum price" type="number" value={profile.pricing.maximum?.toString() ?? ""} onChange={(value) => updatePricing("maximum", value)} placeholder="Optional" />
              <Field label="Currency code" value={profile.pricing.currency} onChange={(value) => updatePricing("currency", value.toUpperCase())} placeholder="INR / USD / GBP" />
            </div>
          </div>

          <TextArea label="Portfolio or proof-of-work links" value={profile.portfolioUrls.join("\n")} onChange={(value) => update("portfolioUrls", value.split(/[\n,;]+/))} placeholder={"https://yourportfolio.example\nhttps://example.com/case-study"} />

          {(error || message) && (
            <div className={`rounded-2xl border px-4 py-3 text-sm ${error ? "border-red-400/20 bg-red-400/[0.04] text-red-300" : "border-emerald-400/20 bg-emerald-400/[0.04] text-emerald-300"}`} role="status">
              {error || message}
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-xs leading-5 text-amber-200/70">
              {storageSource === "server"
                ? "This profile is saved to your workspace and protected by tenant isolation."
                : "Browser storage: this profile is currently saved only in this browser on this device. It will sync to your workspace once profile storage is enabled."}
            </p>
            <button type="submit" disabled={saving} className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60">{saving ? "Saving…" : "Save opportunity profile"}</button>
          </div>
        </form>
      )}
    </section>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return (
    <label className="block space-y-2 text-sm">
      <span className="text-zinc-400">{label}</span>
      <input type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "any" : undefined} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-[#07080a] px-4 py-3 text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-cyan-400" />
    </label>
  );
}

function TextArea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block space-y-2 text-sm">
      <span className="text-zinc-400">{label}</span>
      <textarea rows={3} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="w-full resize-y rounded-2xl border border-white/10 bg-[#07080a] px-4 py-3 text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-cyan-400" />
    </label>
  );
}
