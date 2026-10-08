import Link from "next/link";

const plans = [
  {
    name: "Starter",
    price: "Coming soon",
    description: "For businesses ready to automate their first conversations.",
    features: ["AI receptionist", "Lead capture", "Basic dashboard"],
  },
  {
    name: "Growth",
    price: "Coming soon",
    description: "For teams that want a stronger lead conversion workflow.",
    features: ["Everything in Starter", "Lead qualification", "Follow-up automation"],
    featured: true,
  },
  {
    name: "Scale",
    price: "Talk to us",
    description: "For businesses with higher enquiry volume and custom needs.",
    features: ["Everything in Growth", "Advanced integrations", "Custom workflows"],
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#07080a] px-6 py-10 text-zinc-100 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <nav className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm text-zinc-950">A</span>Atlas AI</Link>
          <Link href="/demo" className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950">Try the demo</Link>
        </nav>

        <section className="py-24 text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">Pricing</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-5xl font-semibold tracking-tight sm:text-6xl">Plans designed to grow with your business.</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-400">Atlas pricing is being finalized while the product moves through its prototype stage.</p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.name} className={`rounded-3xl border p-8 ${plan.featured ? "border-white/30 bg-white/[0.07]" : "border-white/10 bg-white/[0.025]"}`}>
              {plan.featured && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Most likely fit</p>}
              <h2 className="mt-2 text-2xl font-semibold">{plan.name}</h2>
              <p className="mt-4 text-3xl font-semibold">{plan.price}</p>
              <p className="mt-4 min-h-14 leading-7 text-zinc-500">{plan.description}</p>
              <ul className="mt-8 space-y-3 border-t border-white/10 pt-6 text-sm text-zinc-300">
                {plan.features.map((feature) => <li key={feature}>✓ {feature}</li>)}
              </ul>
              <Link href="/demo" className="mt-8 block rounded-xl border border-white/10 px-4 py-3 text-center text-sm font-semibold transition hover:bg-white/[0.06]">Explore the demo</Link>
            </article>
          ))}
        </section>

        <div className="py-16 text-center text-sm text-zinc-600"><Link href="/">← Back to Atlas</Link></div>
      </div>
    </main>
  );
}
