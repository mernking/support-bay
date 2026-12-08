import { auth } from "@/lib/auth";
import { db } from "@/db";
import { donations, memberships } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [allDonations, allMemberships] = await Promise.all([
    db.select().from(donations).where(eq(donations.creatorId, session.user.id)).orderBy(desc(donations.createdAt)),
    db.select().from(memberships).where(eq(memberships.creatorId, session.user.id)),
  ]);
  const completed = allDonations.filter((donation) => donation.status === "completed");
  const total = completed.reduce((sum, donation) => sum + donation.amountCents, 0);
  const activeMemberships = allMemberships.filter((membership) => membership.status === "active");
  const supporters = new Set(completed.map((donation) => donation.supporterEmail).filter(Boolean)).size;
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    const amount = completed.filter((donation) => donation.createdAt >= date && donation.createdAt < next)
      .reduce((sum, donation) => sum + donation.amountCents, 0);
    return { label: date.toLocaleDateString("en", { month: "short" }), amount };
  });
  const maxMonthly = Math.max(...monthly.map((month) => month.amount), 1);

  return (
    <div className="dash-page">
      <div className="dash-heading"><div><p className="dash-overline">Your creator space</p><h1 className="dash-title">Analytics</h1><p className="dash-summary">A closer look at the support your community has sent your way.</p></div></div>
      <section className="dash-stat-grid" aria-label="Support statistics">
        <article className="dash-stat"><p className="dash-stat-label">Total support</p><p className="dash-stat-value">{money(total)}</p><p className="dash-stat-note">Completed one-time support</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Unique supporters</p><p className="dash-stat-value">{supporters}</p><p className="dash-stat-note">A growing circle of kind humans</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Monthly members</p><p className="dash-stat-value">{activeMemberships.length}</p><p className="dash-stat-note">Active recurring support</p></article>
      </section>

      <section className="dash-panel">
        <div className="dash-panel-head"><h2 className="dash-panel-title">Support over the last six months</h2><span className="dash-status">Completed</span></div>
        <div className="dash-chart" role="img" aria-label={`Monthly support amounts: ${monthly.map((month) => `${month.label} ${money(month.amount)}`).join(", ")}`}>
          {monthly.map((month, index) => <div className="dash-chart-column" key={`${month.label}-${index}`}><span className="dash-chart-value">{money(month.amount)}</span><div className="dash-chart-bar" style={{ height: `${Math.max(3, (month.amount / maxMonthly) * 100)}%` }} /><span className="dash-chart-label">{month.label}</span></div>)}
        </div>
      </section>

      <section className="dash-panel mt-4">
        <div className="dash-panel-head"><h2 className="dash-panel-title">Recent support</h2><span className="dash-summary">{completed.length} completed</span></div>
        {completed.length ? <ul className="dash-list">{completed.slice(0, 8).map((donation) => {
          const name = donation.isAnonymous ? "Anonymous supporter" : donation.supporterName || "A supporter";
          return <li className="dash-list-item" key={donation.id}><span className="dash-person-avatar">{name.slice(0, 1).toUpperCase()}</span><span className="dash-list-copy"><strong>{name}</strong><small>{donation.message || "Sent you a little love"} · {new Date(donation.createdAt).toLocaleDateString()}</small></span><span className="dash-list-amount">{money(donation.amountCents)}</span></li>;
        })}</ul> : <div className="dash-empty"><strong>Your support history will show up here.</strong>Once someone backs your work, you’ll see the details here.</div>}
      </section>
    </div>
  );
}
