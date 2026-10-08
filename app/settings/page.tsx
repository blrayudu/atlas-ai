"use client";

import { useEffect, useState } from "react";
import { getBusinessSettings, resetBusinessSettings, saveBusinessSettings } from "@/lib/settings/repository";
import type { BusinessSettings } from "@/lib/settings/types";

const fields: Array<[keyof BusinessSettings, string]> = [
  ["businessName", "Business name"],
  ["industry", "Industry"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["website", "Website"],
  ["location", "Location"],
  ["timezone", "Timezone"],
];

const dayLabels: Array<[keyof BusinessSettings["hours"], string]> = [
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<BusinessSettings>(() => getBusinessSettings());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.setTimeout(() => setSettings(getBusinessSettings()), 0);
  }, []);

  const update = <K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) => {
    setSaved(false);
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const updateHours = (day: keyof BusinessSettings["hours"], value: string) => {
    setSaved(false);
    setSettings((current) => ({ ...current, hours: { ...current.hours, [day]: value } }));
  };

  const handleSave = () => {
    const next = { ...settings, updatedAt: new Date().toISOString() };
    saveBusinessSettings(next);
    setSettings(next);
    setSaved(true);
  };

  const handleReset = () => {
    setSettings(resetBusinessSettings());
    setSaved(false);
  };

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-cyan-400">ATLAS AI · SETTINGS</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Business settings</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Configure the business information and receptionist behavior used by the Atlas prototype.</p>
          </div>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">Prototype · saved locally</span>
        </header>

        <div className="space-y-6">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
            <div className="mb-5"><h2 className="font-semibold">Business profile</h2><p className="mt-1 text-sm text-zinc-500">The identity Atlas uses when representing the business.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(([key, label]) => (
                <label key={key} className="space-y-2 text-sm">
                  <span className="text-zinc-400">{label}</span>
                  <input value={settings[key] as string} onChange={(event) => update(key, event.target.value as BusinessSettings[typeof key])} className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-cyan-400" />
                </label>
              ))}
              <label className="space-y-2 text-sm sm:col-span-2"><span className="text-zinc-400">Description</span><textarea value={settings.description} onChange={(event) => update("description", event.target.value)} rows={3} className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
            <div className="mb-5"><h2 className="font-semibold">Business hours</h2><p className="mt-1 text-sm text-zinc-500">Tell Atlas when the business is normally available.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {dayLabels.map(([day, label]) => <label key={day} className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-sm"><span className="w-24 text-zinc-400">{label}</span><input value={settings.hours[day]} onChange={(event) => updateHours(day, event.target.value)} className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 outline-none focus:border-cyan-400" /></label>)}
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
            <div className="mb-5"><h2 className="font-semibold">AI receptionist</h2><p className="mt-1 text-sm text-zinc-500">Configure the voice and rules for the receptionist. These values are prototype configuration only.</p></div>
            <div className="space-y-4">
              <label className="block space-y-2 text-sm"><span className="text-zinc-400">Receptionist name</span><input value={settings.receptionistName} onChange={(event) => update("receptionistName", event.target.value)} className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
              <label className="block space-y-2 text-sm"><span className="text-zinc-400">Greeting</span><textarea value={settings.greeting} onChange={(event) => update("greeting", event.target.value)} rows={3} className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
              <label className="block space-y-2 text-sm"><span className="text-zinc-400">Instructions</span><textarea value={settings.instructions} onChange={(event) => update("instructions", event.target.value)} rows={4} className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
            <div className="mb-5"><h2 className="font-semibold">Lead qualification</h2><p className="mt-1 text-sm text-zinc-500">Services Atlas can qualify for the demo.</p></div>
            <div className="flex flex-wrap gap-2">{settings.qualificationServices.map((service) => <span key={service} className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200">{service}</span>)}</div>
            <div className="mt-5 space-y-2">{settings.qualificationQuestions.map((question) => <div key={question} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-300">{question}</div>)}</div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button onClick={handleReset} className="text-sm text-zinc-500 hover:text-zinc-300">Reset demo settings</button>
            <div className="flex items-center gap-3"><span className="text-sm text-emerald-400" aria-live="polite">{saved ? "Settings saved ✓" : ""}</span><button onClick={handleSave} className="rounded-2xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-300">Save settings</button></div>
          </div>
        </div>
      </div>
    </main>
  );
}
