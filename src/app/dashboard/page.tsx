import Link from "next/link";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users, donations, memberships } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function DashboardHome() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [[user], recent, allMemberships] = await Promise.all([
    db.select().from(users).where(eq(users.id, session.user.id)),
    db.select().from(donations).where(eq(donations.creatorId, session.user.id)).orderBy(desc(donations.createdAt)).limit(20),
    db.select().from(memberships).where(eq(memberships.creatorId, session.user.id)),
  ]);
  const completed = recent.filter((donation) => donation.status === "completed");
  const total = completed.reduce((sum, donation) => sum + donation.amountCents, 0);
  const supporters = new Set(completed.map((donation) => donation.supporterEmail).filter(Boolean)).size;
  const activeMemberships = allMemberships.filter((membership) => membership.status === "active").length;
  const firstName = user?.name.split(" ")[0] || "creator";

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div><p className="dash-overline">Your creator space</p><h1 className="dash-title">Good to see you, {firstName}.</h1><p className="dash-summary">Here’s how your community is showing up for you.</p></div>
        <Link href={`/u/${user?.username}`} className="dash-action">View your page <ArrowRight size={14} /></Link>
      </div>

      <section className="dash-goal-banner">
        <div><p>YOUR COMMUNITY, IN YOUR CORNER</p><h2>Every bit of support helps your next idea happen.</h2></div>
        <span><Sparkles size={19} /></span>
      </section>

      <section className="dash-stat-grid" aria-label="Your support overview">
        <article className="dash-stat"><p className="dash-stat-label">Total support received</p><p className="dash-stat-value">{money(total)}</p><p className="dash-stat-note">From completed one-time support</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Your supporters</p><p className="dash-stat-value">{supporters}</p><p className="dash-stat-note">People who’ve backed your work</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Active memberships</p><p className="dash-stat-value">{activeMemberships}</p><p className="dash-stat-note">People supporting you each month</p></article>
      </section>

      <section className="dash-panel">
        <div className="dash-panel-head"><h2 className="dash-panel-title">Recent support</h2><Link href="/dashboard/analytics" className="dash-panel-link">See analytics <ArrowRight size={13} /></Link></div>
        {completed.length ? <div className="overflow-x-auto"><table className="dash-table"><thead><tr><th>SUPPORTER</th><th>MESSAGE</th><th>DATE</th><th>AMOUNT</th></tr></thead><tbody>
          {completed.slice(0, 8).map((donation) => {
            const name = donation.isAnonymous ? "Anonymous" : donation.supporterName || "A supporter";
            return <tr key={donation.id}><td><span className="dash-person"><i className="dash-person-avatar">{name.slice(0, 1).toUpperCase()}</i>{name}</span></td><td>{donation.message || "Sent you a little love"}</td><td>{new Date(donation.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</td><td><strong>{money(donation.amountCents)}</strong></td></tr>;
          })}
        </tbody></table></div> : <div className="dash-empty"><Heart size={20} strokeWidth={1.5} /><strong>Your first supporter is just around the corner.</strong>Share your creator page to let your people know you’re here.<br /><Link href={`/u/${user?.username}`} className="dash-panel-link">Open your page <ArrowRight size={12} /></Link></div>}
      </section>
    </div>
  );
}
