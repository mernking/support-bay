import { auth } from "@/lib/auth";
import { db } from "@/db";
import { donations, memberships } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [allDonations, allMemberships] = await Promise.all([
    db.select().from(donations).where(eq(donations.creatorId, session.user.id)).orderBy(desc(donations.createdAt)),
    db.select().from(memberships).where(eq(memberships.creatorId, session.user.id)),
  ]);
  const paidDonations = allDonations.filter((donation) => donation.status === "completed");
  const total = paidDonations.reduce((sum, donation) => sum + donation.amountCents, 0);
  const activeMemberships = allMemberships.filter((membership) => membership.status === "active");
  const supporters = new Set(paidDonations.map((donation) => donation.supporterEmail).filter(Boolean)).size;
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    const amount = paidDonations.filter((donation) => donation.createdAt >= date && donation.createdAt < next)
      .reduce((sum, donation) => sum + donation.amountCents, 0);
    return { label: date.toLocaleDateString("en", { month: "short" }), amount };
  });
  const maxMonthly = Math.max(...monthly.map((month) => month.amount), 1);

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <p className="text-sm text-gray-500">Your creator page</p>
      <h1 className="text-2xl font-bold mt-1">Analytics</h1>
      <p className="text-sm text-gray-500 mt-2">A look at the support your community has sent your way.</p>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-7">
        <article className="border rounded-xl p-5"><p className="text-sm text-gray-500">Total support</p><p className="text-2xl font-bold mt-2">${(total / 100).toFixed(2)}</p></article>
        <article className="border rounded-xl p-5"><p className="text-sm text-gray-500">Unique supporters</p><p className="text-2xl font-bold mt-2">{supporters}</p></article>
        <article className="border rounded-xl p-5"><p className="text-sm text-gray-500">Active memberships</p><p className="text-2xl font-bold mt-2">{activeMemberships.length}</p></article>
      </section>

      <section className="border rounded-xl p-5 mt-6">
        <h2 className="font-semibold">Support over the last six months</h2>
        <div className="flex items-end gap-3 h-48 mt-6" aria-label="Monthly donations chart">
          {monthly.map((month) => <div className="flex-1 flex flex-col items-center justify-end h-full gap-2" key={`${month.label}-${month.amount}`}>
            <span className="text-xs text-gray-500">${(month.amount / 100).toFixed(0)}</span>
            <div className="w-full max-w-12 rounded-t bg-lime-300" style={{ height: `${Math.max(5, (month.amount / maxMonthly) * 100)}%` }} />
            <span className="text-xs text-gray-500">{month.label}</span>
          </div>)}
        </div>
      </section>

      <section className="border rounded-xl p-5 mt-6">
        <h2 className="font-semibold">Recent support</h2>
        {paidDonations.length ? <ul className="divide-y mt-3">{paidDonations.slice(0, 8).map((donation) => <li key={donation.id} className="py-3 flex items-center justify-between gap-4">
          <div><p className="font-medium text-sm">{donation.isAnonymous ? "Anonymous supporter" : donation.supporterName || "A supporter"}</p><p className="text-xs text-gray-500 mt-1">{new Date(donation.createdAt).toLocaleDateString()}</p></div>
          <span className="font-semibold text-sm">${(donation.amountCents / 100).toFixed(2)}</span>
        </li>)}</ul> : <p className="text-sm text-gray-500 mt-3">Your completed donations will show up here.</p>}
      </section>
    </main>
  );
}
