import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen">
      <nav className="flex items-center justify-between px-6 py-4 border-b">
        <span className="text-xl font-bold text-pink-500">SupportBay</span>
        <div className="flex gap-4">
          <Link href="/login" className="text-sm">Log in</Link>
          <Link href="/signup" className="text-sm bg-pink-500 text-white px-4 py-2 rounded">Get started</Link>
        </div>
      </nav>

      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold">Get supported by your audience</h1>
        <p className="text-xl text-gray-600 mt-6">
          SupportBay is the open-source way to accept donations, memberships, and tips — powered by Whop.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/signup" className="bg-pink-500 text-white px-6 py-3 rounded-lg font-semibold">Start for free</Link>
          <Link href="/u/demo" className="border px-6 py-3 rounded-lg font-semibold">See example</Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-8">
        {[
          { title: "One-time & recurring", desc: "Accept tips or monthly memberships." },
          { title: "Funding goals", desc: "Set goals and track progress live." },
          { title: "Messages & embeds", desc: "Supporters leave messages; embed anywhere." },
        ].map((f) => (
          <div key={f.title} className="border rounded-xl p-6">
            <h3 className="font-semibold text-lg">{f.title}</h3>
            <p className="text-gray-600 mt-2">{f.desc}</p>
          </div>
        ))}
      </section>

      <footer className="border-t px-6 py-8 text-center text-sm text-gray-500">
        <Link href="/legal/terms" className="underline">Terms</Link> · Open source · Powered by Whop
      </footer>
    </main>
  );
}