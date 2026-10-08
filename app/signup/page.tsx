import Link from "next/link";

import { signup } from "./actions";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-16 text-zinc-100">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-300">← Atlas AI</Link>
        <div className="mt-8 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-7">
          <p className="text-sm font-medium text-cyan-400">Atlas AI</p>
          <h1 className="mt-2 text-3xl font-semibold">Create your workspace</h1>
          <p className="mt-2 text-sm text-zinc-400">One account gets one initial business workspace. More workspaces can be added later.</p>

          {params.error && (
            <p className="mt-5 rounded-xl border border-red-900/60 bg-red-950/30 px-3 py-2 text-sm text-red-300">{params.error}</p>
          )}

          <form action={signup} className="mt-6 space-y-4">
            <label className="block text-sm text-zinc-300">
              Your name
              <input name="name" type="text" autoComplete="name" className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 outline-none focus:border-cyan-400" />
            </label>
            <label className="block text-sm text-zinc-300">
              Business name
              <input name="businessName" type="text" required autoComplete="organization" className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 outline-none focus:border-cyan-400" />
            </label>
            <label className="block text-sm text-zinc-300">
              Email
              <input name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 outline-none focus:border-cyan-400" />
            </label>
            <label className="block text-sm text-zinc-300">
              Password
              <input name="password" type="password" minLength={8} required autoComplete="new-password" className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 outline-none focus:border-cyan-400" />
            </label>
            <button type="submit" className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-zinc-950 hover:bg-zinc-200">Create workspace</button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-500">
            Already have an account? <Link href="/login" className="text-cyan-400 hover:text-cyan-300">Sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
