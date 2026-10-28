"use client";

import { useEffect, useState } from "react";

type Appointment = {
  id: string;
  lead_id: string;
  scheduled_at: string;
  status: string;
  created_at: string;
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [convertingId, setConvertingId] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/appointments", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Unable to load appointments.");
      setAppointments(body.appointments ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load appointments.");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: string, status: "CANCELLED" | "COMPLETED") {
    const response = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Unable to update appointment.");
      return;
    }
    setAppointments((current) => current.map((item) => (item.id === id ? body.appointment : item)));
  }

  async function convertToCustomer(id: string) {
    setConvertingId(id);
    setError("");
    try {
      const response = await fetch(`/api/appointments/${id}/convert`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Unable to convert appointment to customer.");
      if (body.warning) setError(body.warning);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to convert appointment to customer.");
    } finally {
      setConvertingId(null);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => refresh());
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-cyan-300">Revenue Operations</p>
            <h1 className="mt-1 text-3xl font-semibold">Appointments</h1>
            <p className="mt-2 text-sm text-slate-400">Manage booked lead appointments and their outcomes.</p>
          </div>
          <button onClick={() => void refresh()} className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-900">
            Refresh
          </button>
        </div>

        {error && <div className="mb-5 rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{error}</div>}

        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
          <div className="grid grid-cols-[1fr_1fr_140px_260px] gap-4 border-b border-slate-800 px-5 py-3 text-xs uppercase tracking-wide text-slate-500">
            <span>Lead</span><span>Scheduled</span><span>Status</span><span>Actions</span>
          </div>
          {loading ? (
            <div className="p-8 text-sm text-slate-400">Loading appointments…</div>
          ) : appointments.length === 0 ? (
            <div className="p-8 text-sm text-slate-400">No appointments yet.</div>
          ) : (
            appointments.map((appointment) => (
              <div key={appointment.id} className="grid grid-cols-[1fr_1fr_140px_260px] items-center gap-4 border-b border-slate-800 px-5 py-4 last:border-0">
                <span className="truncate text-sm text-slate-200">{appointment.lead_id}</span>
                <span className="text-sm text-slate-300">{new Date(appointment.scheduled_at).toLocaleString()}</span>
                <span className="text-xs font-medium text-slate-300">{appointment.status}</span>
                <div className="flex flex-wrap gap-2">
                  {appointment.status === "CONFIRMED" && (
                    <>
                      <button onClick={() => void updateStatus(appointment.id, "COMPLETED")} className="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-800">Complete</button>
                      <button onClick={() => void updateStatus(appointment.id, "CANCELLED")} className="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs hover:bg-slate-800">Cancel</button>
                    </>
                  )}
                  {appointment.status === "COMPLETED" && (
                    <button
                      onClick={() => void convertToCustomer(appointment.id)}
                      disabled={convertingId === appointment.id}
                      className="rounded-md bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {convertingId === appointment.id ? "Converting…" : "Convert to customer"}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
