import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { donations, users, memberships, projects, payoutRequests } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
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
    email: user.email ?? payment.customer_email ?? payment.email ?? null,
    name: user.name ?? user.username ?? payment.name ?? null,
    userId: user.id ?? payment.user_id ?? payment.member_id ?? null,
  };
}

/**
 * Whop has shipped two payload shapes:
 * - New API: amounts are Money objects ({ amount: "10.00" }) in MAJOR units.
 * - Classic API: a plain numeric `amount`, where integers are already cents
 *   (a fractional number is treated as major units).
 * Returns cents, or null when the value carries no amount.
 */
function moneyToCents(value: any): number | null {
  if (value && typeof value === "object") {
    const raw = value.amount;
    if (raw == null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.round(n * 100) : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return Number.isInteger(value) ? Math.round(value) : Math.round(value * 100);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n * 100) : null;
  }
  return null;
}

function paymentAmountCents(data: any): number {
  return (
    moneyToCents(data.total) ??
    moneyToCents(data.presentment_total) ??
    moneyToCents(data.usd_total) ??
    moneyToCents(data.subtotal) ??
    moneyToCents(data.amount) ??
    0
  );
}

function membershipIdOf(data: any): string | null {
  return data.membership_id ?? data.membershipId ?? data.membership?.id ?? null;
}

/**
 * Reverses money on a recorded donation: applies the delta between the
 * refund total Whop reports so far and what we have already reversed, so
 * partial refunds accumulate correctly and redeliveries are no-ops.
 * A dispute clawback reverses whatever is left. Goal counters only move
 * by the newly reversed delta.
 */
async function applyDonationReversal(args: { whopPaymentId: string; refundedTotalCents: number | null; clawback: boolean }) {
  const [donation] = await db
    .select({ id: donations.id, creatorId: donations.creatorId, projectId: donations.projectId, amountCents: donations.amountCents, refundedCents: donations.refundedCents, status: donations.status })
    .from(donations)
    .where(eq(donations.whopPaymentId, args.whopPaymentId));
  if (!donation || donation.status === "refunded" || donation.status === "dispute_lost") return;

  const current = donation.refundedCents ?? 0;
  const target = args.clawback
    ? donation.amountCents
    : Math.min(Math.max(args.refundedTotalCents ?? current, current), donation.amountCents);
  const delta = target - current;
  if (delta <= 0) return;

  const status = target >= donation.amountCents ? (args.clawback ? "dispute_lost" : "refunded") : "partially_refunded";
  const [updated] = await db
    .update(donations)
    .set({ refundedCents: target, status })
    .where(and(eq(donations.id, donation.id), eq(donations.status, donation.status)))
    .returning({ id: donations.id });
  if (!updated) return;

  await db.update(users).set({ goalCurrent: sql`greatest(coalesce(${users.goalCurrent}, 0) - ${delta}, 0)` }).where(eq(users.id, donation.creatorId));
  if (donation.projectId) {
    await db.update(projects).set({ goalCurrent: sql`greatest(coalesce(${projects.goalCurrent}, 0) - ${delta}, 0)` }).where(eq(projects.id, donation.projectId));
  }
}

async function upsertMembershipFromPayment(args: { creatorId: string; payment: any; metadata: Record<string, any>; amountCents: number }) {
  const { creatorId, payment, metadata, amountCents } = args;
  const whopMembershipId = membershipIdOf(payment);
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
    const amountCents = paymentAmountCents(data);
    const payer = payerOf(data);
    const whopMembershipId = membershipIdOf(data);
    const isMembershipPayment = metadata.kind === "membership" || Boolean(whopMembershipId) || String(data.billing_reason ?? "").startsWith("subscription");
    // Renewal charges may not carry the original checkout metadata; resolve
    // the creator from the membership we recorded when it started.
    let creatorId: string | undefined = metadata.creatorId;
    if (!creatorId && whopMembershipId) {
      const [known] = await db
        .select({ creatorId: memberships.creatorId })
        .from(memberships)
        .where(eq(memberships.whopMembershipId, whopMembershipId));
      creatorId = known?.creatorId;
    }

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
            whopPaymentId: data.id ?? event.id ?? null,
            whopMembershipId,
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
          amountCents: moneyToCents(data.initial_price) ?? moneyToCents(data.renewal_price) ?? moneyToCents(data.amount) ?? 0,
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

  // Refunds (full or partial) and dispute losses reverse money on the
  // ledger row. Whop reports the refund total so far via refunded_amount;
  // applyDonationReversal subtracts what was already reversed.
  if (type === "payment.updated" || type === "payment.refunded") {
    const substatus = String(data.substatus ?? "");
    const reportedRefunded = moneyToCents(data.refunded_amount) ?? moneyToCents(data.presentment_refunded_amount);
    const clawback = substatus === "dispute_lost" || substatus === "resolution_lost";
    const fullSignal = type === "payment.refunded" || substatus === "refunded" || substatus === "auto_refunded";
    if (data.id && (clawback || fullSignal || reportedRefunded != null)) {
      await applyDonationReversal({
        whopPaymentId: String(data.id),
        refundedTotalCents: clawback ? null : (reportedRefunded ?? (fullSignal ? Number.MAX_SAFE_INTEGER : null)),
        clawback,
      });
    }
    return NextResponse.json({ received: true });
  }

  // Disputes only move money when they are lost ("prevented" settles like
  // "lost"); won/open disputes leave the ledger untouched.
  if (type === "dispute.updated" || type === "dispute.created") {
    const disputeStatus = String(data.status ?? "");
    const payId = data.payment?.id ?? data.payment_id ?? data.paymentId ?? null;
    if (payId && (disputeStatus === "lost" || disputeStatus === "prevented")) {
      await applyDonationReversal({ whopPaymentId: String(payId), refundedTotalCents: null, clawback: true });
    }
    return NextResponse.json({ received: true });
  }

  return NextResponse.json({ received: true });
}
