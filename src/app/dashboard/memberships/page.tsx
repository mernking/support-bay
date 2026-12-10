import { getCurrentCreator } from "@/lib/current-creator";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { memberships } from "@/db/schema";
import { eq } from "drizzle-orm";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function MembershipsPage() {
  const creator = await getCurrentCreator();
  if (!creator) redirect("/sign-in");

  const all = await db.select().from(memberships).where(eq(memberships.creatorId, creator.profile.id)).orderBy(memberships.createdAt);
  const active = all.filter((membership) => membership.status === "active");
  const monthlyTotal = active.reduce((sum, membership) => sum + membership.amountCents, 0);

  return (
    <div className="dash-page">
      <div className="dash-heading"><div><p className="dash-overline">Your creator space</p><h1 className="dash-title">Memberships</h1><p className="dash-summary">The people who choose to support your work every month.</p></div></div>
      <section className="dash-stat-grid" aria-label="Membership statistics">
        <article className="dash-stat"><p className="dash-stat-label">Active members</p><p className="dash-stat-value">{active.length}</p><p className="dash-stat-note">Your recurring supporters</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Monthly support</p><p className="dash-stat-value">{money(monthlyTotal)}</p><p className="dash-stat-note">From active memberships (includes ending-soon)</p></article>
        <article className="dash-stat"><p className="dash-stat-label">All memberships</p><p className="dash-stat-value">{all.length}</p><p className="dash-stat-note">Including past members</p></article>
      </section>

      <section className="dash-panel">
        <div className="dash-panel-head"><h2 className="dash-panel-title">Your members</h2><span className="dash-summary">{active.length} active</span></div>
        {all.length ? <ul className="dash-list">{all.map((membership) => <li className="dash-membership-card" key={membership.id}>
          <div><h3>{membership.tier}</h3><p>{membership.supporterEmail}</p><small className="dash-summary">Joined {new Date(membership.createdAt).toLocaleDateString()}</small></div>
          <div className="dash-membership-meta"><strong>{money(membership.amountCents)}<span className="dash-summary"> / month</span></strong><small><span className={`dash-status${membership.status === "active" ? "" : " inactive"}`}>{membership.status === "active" ? (membership.cancelAtPeriodEnd ? "Ending soon" : "Active") : "Ended"}</span></small></div>
        </li>)}</ul> : <div className="dash-empty"><strong>Your first monthly member is waiting to meet you.</strong>Share your creator page and invite your community to become a regular part of your work.</div>}
      </section>
    </div>
  );
}
