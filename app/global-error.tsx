"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
          <section className="w-full max-w-lg rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-400">Atlas AI</p>
            <h1 className="mt-3 text-3xl font-semibold">Something went wrong.</h1>
            <p className="mt-3 text-slate-300">The application hit an unexpected error. Try again before contacting support.</p>
            <button
              type="button"
              onClick={() => reset()}
              className="mt-6 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
