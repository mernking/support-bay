import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Heart } from "lucide-react";
import { db } from "@/db";
import { memberships, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getCurrentCreator } from "@/lib/current-creator";
import { CancelSubscriptionButton } from "@/components/profile/cancel-subscription-button";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function SubscriptionPage() {
  const creator = await getCurrentCreator();
  if (!creator) redirect("/sign-in");

  const mine = await db
    .select()
    .from(memberships)
    .where(eq(memberships.supporterEmail, creator.profile.email.toLowerCase()))
    .orderBy(desc(memberships.createdAt));

  const creators = mine.length
    ? await db.select({ id: users.id, name: users.name, username: users.username }).from(users)
    : [];
  const creatorById = new Map(creators.map((c) => [c.id, c]));

  return (
    <main className="creator-public-page subscription-page">
      <header className="creator-public-header">
        <Link href="/" className="brand"><span className="brand-mark"><Heart size={15} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link>
        <span>Your monthly support</span>
      </header>
      <div className="creator-public-wrap subscription-wrap">
        <Link href="/dashboard" className="creator-back-link"><ArrowLeft size={14} /> Back to dashboard</Link>
        <div className="dash-heading">
          <div>
            <p className="dash-overline">You’re a supporter, too</p>
            <h1 className="dash-title">My subscriptions</h1>
            <p className="dash-summary">Monthly support you give to creators. Cancel anytime — you’ll keep access until the current period ends.</p>
          </div>
        </div>

        {mine.length ? (
          <ul className="dash-list subscription-list">
            {mine.map((membership) => {
              const creatorInfo = creatorById.get(membership.creatorId);
              const endingSoon = membership.status === "active" && membership.cancelAtPeriodEnd;
              return (
                <li className="dash-membership-card" key={membership.id}>
                  <div>
                    <h3>{creatorInfo ? `Supporting ${creatorInfo.name}` : "Monthly support"}</h3>
                    <p>{membership.tier} · {money(membership.amountCents)} / month</p>
                    <small className="dash-summary">
                      Since {new Date(membership.createdAt).toLocaleDateString()}
                      {membership.expiresAt ? ` · Renews/access until ${new Date(membership.expiresAt).toLocaleDateString()}` : ""}
                    </small>
                    {endingSoon && <p className="subscription-ending-note">Ends at period end — you won’t be charged again.</p>}
                  </div>
                  <div className="dash-membership-meta">
                    <small>
                      <span className={`dash-status${membership.status === "active" && !endingSoon ? "" : " inactive"}`}>
                        {membership.status === "active" ? (endingSoon ? "Ending soon" : "Active") : "Ended"}
                      </span>
                    </small>
                    {membership.status === "active" && !endingSoon && <CancelSubscriptionButton membershipId={membership.id} />}
                    {creatorInfo && (
                      <Link href={`/u/${creatorInfo.username}`} className="subscription-creator-link">Visit creator page</Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="dash-empty subscription-empty">
            <strong>No monthly subscriptions yet.</strong>
            When you support a creator monthly with the same email you signed in with, it will show up here so you can manage or cancel it.
          </div>
        )}

        <p className="subscription-help">Problems canceling here? You can also manage billing from your Whop account email receipts.</p>
      </div>
      <footer className="creator-public-footer"><Link href="/" className="brand"><span className="brand-mark"><Heart size={13} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link><span>Thank you for supporting creators.</span><span>Powered by Whop</span></footer>
    </main>
  );
}
