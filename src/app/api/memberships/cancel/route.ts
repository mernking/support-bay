import { NextRequest, NextResponse } from "next/server";
import { getCurrentCreator } from "@/lib/current-creator";
import { db } from "@/db";
import { memberships } from "@/db/schema";
import { whop } from "@/lib/whop";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  membershipId: z.string().uuid(),
  mode: z.enum(["period_end", "immediate"]).default("period_end"),
  reason: z.string().max(500).optional(),
});

/**
 * Cancel a monthly membership at the supporter's request.
 * - period_end (default, kindest): stops auto-renewal, keeps access until
 *   the current period ends (Whop cancel_at_period_end=true).
 * - immediate: revokes access right away.
 * Supporters are matched by their signed-in account email, so nobody can
 * cancel someone else's membership.
 */
export async function POST(req: NextRequest) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to manage your subscription." }, { status: 401 });

  try {
    const { membershipId, mode, reason } = schema.parse(await req.json());
    const email = creator.profile.email.toLowerCase();

    const [membership] = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.id, membershipId), eq(memberships.supporterEmail, email)));
    if (!membership) return NextResponse.json({ error: "We couldn’t find that subscription under your account." }, { status: 404 });
    if (membership.status !== "active") return NextResponse.json({ error: "This subscription is already ended." }, { status: 400 });
    if (!membership.whopMembershipId) return NextResponse.json({ error: "This subscription has no Whop membership to cancel yet." }, { status: 409 });

    const result: any = await whop.memberships.cancel({
      id: membership.whopMembershipId,
      cancel_at_period_end: mode === "period_end",
      ...(reason?.trim() ? { reason: reason.trim() } : {}),
    } as any);

    const periodEnd: string | null = result?.current_period_end ?? null;
    const cancelAtPeriodEnd = mode === "period_end";
    await db
      .update(memberships)
      .set({
        status: cancelAtPeriodEnd ? "active" : "inactive",
        cancelAtPeriodEnd,
        cancelledAt: new Date(),
        expiresAt: periodEnd ? new Date(periodEnd) : membership.expiresAt,
      })
      .where(eq(memberships.id, membershipId));

    return NextResponse.json({ ok: true, mode, expiresAt: periodEnd ?? membership.expiresAt });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Check your choice." }, { status: 400 });
    console.error("[memberships/cancel] failed:", error);
    return NextResponse.json({ error: "We couldn’t cancel in Whop just now. Please try again, or cancel from your Whop account." }, { status: 502 });
  }
}
