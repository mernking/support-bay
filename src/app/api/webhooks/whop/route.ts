import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { donations, users, memberships, projects } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import crypto from "crypto";

const SECRET = process.env.WHOP_WEBHOOK_SECRET ?? "";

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
    const amount = payment.amount ?? 0;

    if (creatorId) {
      const [project] = requestedProjectId
        ? await db.select({ id: projects.id, creatorId: projects.creatorId }).from(projects).where(eq(projects.id, requestedProjectId))
        : [];
      const projectId = project?.creatorId === creatorId ? project.id : null;
      await db.insert(donations).values({
        creatorId,
        projectId,
        supporterEmail: payment.user?.email ?? null,
        supporterName: payment.user?.name ?? null,
        amountCents: Math.round(amount * 100),
        message: metadata.message ?? null,
        whopPaymentId: payment.id,
        status: "completed",
        isAnonymous: metadata.anonymous === "true",
      });

      const [creator] = await db.select().from(users).where(eq(users.id, creatorId));
      if (creator?.goalTarget) {
        await db.update(users).set({ goalCurrent: sql`coalesce(${users.goalCurrent}, 0) + ${Math.round(amount * 100)}` }).where(eq(users.id, creatorId));
      }
      if (projectId) {
        await db.update(projects).set({ goalCurrent: sql`coalesce(${projects.goalCurrent}, 0) + ${Math.round(amount * 100)}` }).where(eq(projects.id, projectId));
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
