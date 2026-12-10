import { NextRequest, NextResponse } from "next/server";
import { getCurrentCreator } from "@/lib/current-creator";
import { db } from "@/db";
import { payoutRequests } from "@/db/schema";
import { getCreatorEarnings } from "@/lib/creator-payouts";
import { whop } from "@/lib/whop";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  amountCents: z.number().int().positive(),
  note: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to request a payout." }, { status: 401 });

  try {
    const { amountCents, note } = schema.parse(await req.json());
    const earnings = await getCreatorEarnings(creator.profile.id);
    if (amountCents > earnings.availableCents) {
      return NextResponse.json(
        { error: `You have $${(earnings.availableCents / 100).toFixed(2)} available. Request ${amountCents / 100} or less.` },
        { status: 400 },
      );
    }

    const [request] = await db
      .insert(payoutRequests)
      .values({ creatorId: creator.profile.id, amountCents, note: note?.trim() || null, status: "requested" })
      .returning({ id: payoutRequests.id });

    // Money currently settles into the platform Whop company. If this creator
    // later connects their own Whop account (users.whopCompanyId), send the
    // balance there via transfers.create; until then the request stays queued
    // for admin disbursement from Whop so nothing is silently lost.
    const destinationId = process.env.WHOP_PAYOUT_DESTINATION_ID?.trim();
    const originId = process.env.WHOP_COMPANY_ID;
    let transferStatus: string | null = null;
    if (destinationId && originId) {
      try {
        await whop.transfers.create({ type: "balance", amount: amountCents / 100, currency: "usd", destination_id: destinationId, origin_id: originId } as any);
        await db.update(payoutRequests).set({ status: "processing", updatedAt: new Date() }).where(eq(payoutRequests.id, request.id));
        transferStatus = "processing";
      } catch (transferError) {
        console.error("[payout] Whop transfer failed, keeping request queued:", transferError);
      }
    }

    return NextResponse.json({ ok: true, request, transferStatus }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Check the amount." }, { status: 400 });
    console.error("[payout] request failed:", error);
    return NextResponse.json({ error: "Your payout request could not be recorded." }, { status: 500 });
  }
}
