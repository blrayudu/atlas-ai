export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-16 text-zinc-100">
      <div className="mx-auto flex min-h-[70vh] max-w-6xl flex-col justify-center">
        <div className="mb-6 inline-flex w-fit rounded-full border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm text-zinc-400">
          Atlas AI · Foundation ready
        </div>
        <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-7xl">
          Your AI employee for turning enquiries into customers.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-400">
          Atlas is being built to capture, qualify, follow up with, and book leads for small businesses.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a
            href="/demo"
            className="rounded-xl bg-white px-5 py-3 font-medium text-zinc-950 transition hover:bg-zinc-200"
          >
            Try the demo
          </a>
          <a
            href="/dashboard"
            className="rounded-xl border border-zinc-700 px-5 py-3 font-medium text-zinc-200 transition hover:bg-zinc-900"
          >
            View dashboard
          </a>
        </div>
      </div>
    </main>
  );
}
