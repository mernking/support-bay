import "server-only";
import { db } from "@/db";
import { donations, memberships, payoutRequests } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

/** Statuses treated as money actually received. Renewal payments land here via payment.succeeded. */
export const PAID_STATUSES = ["completed", "paid", "succeeded", "complete", "partially_refunded"] as const;

/** Money still kept from a donation after any refunds/clawbacks. */
export const netDonationCents = (d: { amountCents: number; refundedCents?: number | null }) =>
  Math.max(0, d.amountCents - (d.refundedCents ?? 0));

export async function getCreatorEarnings(creatorId: string) {
  const [allDonations, allMemberships, requests] = await Promise.all([
    db.select().from(donations).where(eq(donations.creatorId, creatorId)).orderBy(desc(donations.createdAt)),
    db.select().from(memberships).where(eq(memberships.creatorId, creatorId)),
    db.select().from(payoutRequests).where(eq(payoutRequests.creatorId, creatorId)).orderBy(desc(payoutRequests.createdAt)),
  ]);

  const paid = allDonations.filter((d) => (PAID_STATUSES as readonly string[]).includes(d.status));
  const paidTotalCents = paid.reduce((sum, d) => sum + netDonationCents(d), 0);
  const requestedTotalCents = requests
    .filter((r) => r.status === "requested" || r.status === "processing")
    .reduce((sum, r) => sum + r.amountCents, 0);
  const paidOutTotalCents = requests
    .filter((r) => r.status === "paid")
    .reduce((sum, r) => sum + r.amountCents, 0);

  return {
    allDonations,
    allMemberships,
    requests,
    paid,
    paidTotalCents,
    requestedTotalCents,
    paidOutTotalCents,
    availableCents: Math.max(0, paidTotalCents - requestedTotalCents - paidOutTotalCents),
    activeMemberships: allMemberships.filter((m) => m.status === "active"),
    supporters: new Set(paid.map((d) => d.supporterEmail).filter(Boolean)).size,
  };
}
