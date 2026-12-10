import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { donations, users, memberships, projects } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import crypto from "crypto";

const SECRET = process.env.WHOP_WEBHOOK_SECRET ?? "";

async function upsertMembershipFromPayment({
  creatorId,
  payment,
  metadata,
  amountCents,
}: {
  creatorId: string;
  payment: any;
  metadata: Record<string, any>;
  amountCents: number;
}) {
  const whopMembershipId = payment.membership_id ?? payment.membershipId ?? payment.membership?.id ?? null;
  const supporterEmail = payment.user?.email ?? payment.email ?? "unknown";
  if (!whopMembershipId) return;
  await db.insert(memberships).values({
    creatorId,
    supporterEmail,
    tier: metadata.tier ?? "Monthly Support",
    amountCents,
    whopMembershipId,
    status: "active",
  }).onConflictDoUpdate({
    target: memberships.whopMembershipId,
    set: { status: "active", amountCents, supporterEmail },
  });
}

function verifySignature(body: string, signature: string): boolean {
  if (!SECRET) return true; // dev mode
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("whop-signature") ?? req.headers.get("x-whop-signature") ?? "";

  if (!verifySignature(body, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: any;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (event.type === "payment.succeeded") {
    const payment = event.data ?? {};
    const metadata = payment.metadata ?? {};
    const creatorId = metadata.creatorId;
    const requestedProjectId = metadata.projectId;
    const amount = Number(payment.amount ?? 0);
    const isMembershipPayment = metadata.kind === "membership" || Boolean(payment.membership_id) || Boolean(payment.membershipId);
    const amountCents = Math.round(amount * 100);

    if (creatorId && amountCents > 0) {
      const [project] = requestedProjectId
        ? await db.select({ id: projects.id, creatorId: projects.creatorId }).from(projects).where(eq(projects.id, requestedProjectId))
        : [];
      const projectId = project?.creatorId === creatorId ? project.id : null;
      await db.insert(donations).values({
        creatorId,
        projectId,
        supporterEmail: payment.user?.email ?? null,
        supporterName: payment.user?.name ?? null,
        amountCents,
        message: metadata.message ?? null,
        whopPaymentId: payment.id ?? null,
        status: "completed",
        isAnonymous: metadata.anonymous === "true",
      }).onConflictDoNothing();

      if (isMembershipPayment) await upsertMembershipFromPayment({ creatorId, payment, metadata, amountCents });

      const [creator] = await db.select().from(users).where(eq(users.id, creatorId));
      if (creator?.goalTarget) {
        await db.update(users).set({ goalCurrent: sql`coalesce(${users.goalCurrent}, 0) + ${amountCents}` }).where(eq(users.id, creatorId));
      }
      if (projectId) {
        await db.update(projects).set({ goalCurrent: sql`coalesce(${projects.goalCurrent}, 0) + ${amountCents}` }).where(eq(projects.id, projectId));
      }
    }
  }

  if (event.type === "membership.went_valid" || event.type === "membership.activated") {
    const m = event.data ?? {};
    const metadata = m.metadata ?? {};
    const creatorId = metadata.creatorId;
    if (creatorId) {
      await db.insert(memberships).values({
        creatorId,
        supporterEmail: m.user?.email ?? "unknown",
        tier: metadata.tier ?? "default",
        amountCents: Math.round((m.amount ?? 0) * 100),
        whopMembershipId: m.id,
        status: "active",
      });
    }
  }

  if (event.type === "membership.went_invalid" || event.type === "membership.deactivated") {
    const m = event.data ?? {};
    if (m.id) {
      await db.update(memberships).set({ status: "inactive" }).where(eq(memberships.whopMembershipId, m.id));
    }
  }

  return NextResponse.json({ received: true });
}
