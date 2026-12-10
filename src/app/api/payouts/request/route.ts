import { NextRequest, NextResponse } from "next/server";
import { getCurrentCreator } from "@/lib/current-creator";
import { db } from "@/db";
import { payoutRequests, users } from "@/db/schema";
import { getCreatorEarnings } from "@/lib/creator-payouts";
import { whop } from "@/lib/whop";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  amountCents: z.number().int().positive(),
  note: z.string().max(500).optional(),
});

/**
 * SaaS money rule: support money settles in the platform Whop company.
 * The database ledger (donations validated by the signed webhook) is the
 * balance each creator may request. On request we immediately move the
 * amount out of the platform balance via Whop when a destination is known:
 *  1. creator's own Whop account (users.whopCompanyId) via transfers, else
 *  2. WHOP_PAYOUT_DESTINATION_ID (creator Whop user/account) via transfers.
 * If neither is configured the request stays queued (status=requested) so
 * no money is ever lost — an admin pays it from Whop and marks it paid.
 * transfer.completed / payout.completed webhooks flip it to paid.
 */
export async function POST(req: NextRequest) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to request a payout." }, { status: 401 });

  try {
    const { amountCents, note } = schema.parse(await req.json());
    const earnings = await getCreatorEarnings(creator.profile.id);
    if (amountCents > earnings.availableCents) {
      return NextResponse.json(
        { error: `You have $${(earnings.availableCents / 100).toFixed(2)} available. Request $${amountCents / 100} or less.` },
        { status: 400 },
      );
    }

    const [request] = await db
      .insert(payoutRequests)
      .values({ creatorId: creator.profile.id, amountCents, note: note?.trim() || null, status: "requested" })
      .returning({ id: payoutRequests.id });

    const [me] = await db.select({ whopCompanyId: users.whopCompanyId }).from(users).where(eq(users.id, creator.profile.id));
    const destinationId = me?.whopCompanyId?.trim() || process.env.WHOP_PAYOUT_DESTINATION_ID?.trim() || "";
    const originId = process.env.WHOP_COMPANY_ID;

    let transferStatus: string | null = null;
    let whopTransferId: string | null = null;
    if (destinationId && originId && destinationId !== originId) {
      try {
        const transfer: any = await whop.transfers.create({
          type: "balance",
          amount: amountCents / 100,
          currency: "usd",
          destination_id: destinationId,
          origin_id: originId,
        } as any);
        whopTransferId = transfer?.id ?? null;
        await db
          .update(payoutRequests)
          .set({ status: "processing", whopTransferId, updatedAt: new Date() })
          .where(eq(payoutRequests.id, request.id));
        transferStatus = "processing";
      } catch (transferError) {
        // Keep the queued request; creator can retry once Whop destination is set up.
        console.error("[payout] immediate Whop transfer failed, request stays queued:", transferError);
      }
    }

    return NextResponse.json(
      {
        ok: true,
        request,
        transferStatus,
        message: transferStatus === "processing"
          ? "Payout sent to Whop and processing now."
          : "Payout requested. It will be sent from your Whop balance as soon as your payout destination is connected.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Check the amount." }, { status: 400 });
    console.error("[payout] request failed:", error);
    return NextResponse.json({ error: "Your payout request could not be recorded." }, { status: 500 });
  }
}
