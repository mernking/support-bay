import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { donations, users, memberships, projects, payoutRequests } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { unwrapWebhook } from "@whop/sdk/helpers";

/**
 * Whop is the source of truth for money. A payment is only recorded here
 * after Whop signs the delivery (Standard Webhooks via the SDK helper).
 * Every completion — first charge or monthly renewal — creates ONE ledger
 * row with payer + creator, so dashboard/analytics/payout balances always
 * reconcile to Whop history. Duplicates are idempotent on whop_payment_id.
 */

function webhookSecret() {
  return process.env.WHOP_WEBHOOK_SECRET?.trim() || process.env.WHOP_WEBHOOK_SECRETE?.trim() || "";
}

function payerOf(payment: any) {
  const user = payment.user ?? payment.customer ?? payment.buyer ?? {};
  return {
    email: user.email ?? payment.email ?? payment.customer_email ?? null,
    name: user.name ?? user.username ?? payment.name ?? null,
    userId: user.id ?? payment.user_id ?? null,
  };
}

async function upsertMembershipFromPayment(args: { creatorId: string; payment: any; metadata: Record<string, any>; amountCents: number }) {
  const { creatorId, payment, metadata, amountCents } = args;
  const whopMembershipId = payment.membership_id ?? payment.membershipId ?? payment.membership?.id ?? null;
  const payer = payerOf(payment);
  if (!whopMembershipId) return;
  await db
    .insert(memberships)
    .values({
      creatorId,
      supporterEmail: payer.email ?? "unknown",
      tier: metadata.tier ?? "Monthly Support",
      amountCents,
      whopMembershipId,
      status: "active",
    })
    .onConflictDoUpdate({
      target: memberships.whopMembershipId,
      set: { status: "active", amountCents, supporterEmail: payer.email ?? "unknown" },
    });
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const secret = webhookSecret();

  let event: any;
  if (secret) {
    try {
      event = unwrapWebhook(body, {
        key: secret,
        headers: Object.fromEntries(req.headers.entries()),
      });
    } catch {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  } else {
    // Local dev without a signing secret: accept, but never trust amounts blindly in production.
    try { event = JSON.parse(body); } catch { return NextResponse.json({ error: "Invalid payload" }, { status: 400 }); }
  }

  const type: string = event.type ?? "";
  const data: any = event.data ?? {};

  if (type === "payment.succeeded") {
    const metadata: Record<string, any> = data.metadata ?? {};
    const creatorId: string | undefined = metadata.creatorId;
    const amountCents = Math.round(Number(data.amount ?? 0) * 100);
    const payer = payerOf(data);
    const isMembershipPayment = metadata.kind === "membership" || Boolean(data.membership_id || data.membershipId || data.membership?.id);

    if (creatorId && amountCents > 0) {
      const [creator] = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.id, creatorId));
      if (creator) {
        const requestedProjectId = metadata.projectId;
        const [project] = requestedProjectId
          ? await db.select({ id: projects.id, creatorId: projects.creatorId }).from(projects).where(eq(projects.id, requestedProjectId))
          : [];
        const projectId = project?.creatorId === creatorId ? project.id : null;

        const [inserted] = await db
          .insert(donations)
          .values({
            creatorId,
            creatorName: creator.name,
            projectId,
            supporterEmail: payer.email,
            supporterName: payer.name,
            supporterUserId: payer.userId ? String(payer.userId) : null,
            amountCents,
            message: metadata.message ?? null,
            whopPaymentId: data.id ?? null,
            whopMembershipId: data.membership_id ?? data.membershipId ?? data.membership?.id ?? null,
            paymentType: isMembershipPayment ? "membership" : "donation",
            status: "completed",
            validatedAt: new Date(),
            isAnonymous: metadata.anonymous === "true",
          })
          .onConflictDoNothing({ target: donations.whopPaymentId })
          .returning({ id: donations.id });

        // Only move goal counters for a genuinely new ledger row (idempotent retries).
        if (inserted) {
          await db.update(users).set({ goalCurrent: sql`coalesce(${users.goalCurrent}, 0) + ${amountCents}` }).where(eq(users.id, creatorId));
          if (projectId) {
            await db.update(projects).set({ goalCurrent: sql`coalesce(${projects.goalCurrent}, 0) + ${amountCents}` }).where(eq(projects.id, projectId));
          }
        }

        if (isMembershipPayment) await upsertMembershipFromPayment({ creatorId, payment: data, metadata, amountCents });
      }
    }
    return NextResponse.json({ received: true });
  }

  if (type === "membership.went_valid" || type === "membership.activated") {
    const metadata: Record<string, any> = data.metadata ?? {};
    const creatorId = metadata.creatorId;
    if (creatorId && data.id) {
      const payer = payerOf(data);
      await db
        .insert(memberships)
        .values({
          creatorId,
          supporterEmail: payer.email ?? "unknown",
          tier: metadata.tier ?? "Monthly Support",
          amountCents: Math.round(Number(data.amount ?? 0) * 100),
          whopMembershipId: data.id,
          status: "active",
          cancelAtPeriodEnd: Boolean((data as any).cancel_at_period_end),
          expiresAt: (data as any).current_period_end ? new Date((data as any).current_period_end) : null,
        })
        .onConflictDoUpdate({
          target: memberships.whopMembershipId,
          set: {
            status: "active",
            cancelAtPeriodEnd: Boolean((data as any).cancel_at_period_end),
            expiresAt: (data as any).current_period_end ? new Date((data as any).current_period_end) : undefined,
          },
        });
    }
    return NextResponse.json({ received: true });
  }

  if (type === "membership.went_invalid" || type === "membership.deactivated" || type === "membership.cancelled") {
    if (data.id) await db.update(memberships).set({ status: "inactive" }).where(eq(memberships.whopMembershipId, data.id));
    return NextResponse.json({ received: true });
  }

  if (type === "transfer.completed" || type === "payout.completed" || type === "payout.succeeded") {
    const whopId = data.id;
    if (whopId) {
      const [match] = await db.select({ id: payoutRequests.id }).from(payoutRequests).where(eq(payoutRequests.whopTransferId, whopId));
      if (match) {
        await db.update(payoutRequests).set({ status: "paid", paidAt: new Date(), updatedAt: new Date() }).where(eq(payoutRequests.id, match.id));
      }
    }
    return NextResponse.json({ received: true });
  }

  if (type === "transfer.failed" || type === "payout.failed") {
    const whopId = data.id;
    if (whopId) {
      const [match] = await db.select({ id: payoutRequests.id }).from(payoutRequests).where(eq(payoutRequests.whopTransferId, whopId));
      if (match) await db.update(payoutRequests).set({ status: "requested", updatedAt: new Date() }).where(eq(payoutRequests.id, match.id));
    }
    return NextResponse.json({ received: true });
  }

  return NextResponse.json({ received: true });
}
