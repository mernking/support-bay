import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { projects, users } from "@/db/schema";
import { createWhopCheckout } from "@/lib/whop-checkout";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  creatorId: z.string().uuid(),
  projectId: z.string().uuid().optional(),
  amountCents: z.number().int().positive().min(100),
  message: z.string().max(500).optional(),
  anonymous: z.boolean().default(false),
  membership: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const data = schema.parse(await req.json());

    if (data.projectId && data.membership) {
      return NextResponse.json({ error: "Project support is a one-time contribution." }, { status: 400 });
    }

    const [creator] = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.id, data.creatorId));
    if (!creator) return NextResponse.json({ error: "Creator not found." }, { status: 404 });

    let projectTitle: string | null = null;
    if (data.projectId) {
      const [project] = await db
        .select({ id: projects.id, creatorId: projects.creatorId, title: projects.title })
        .from(projects)
        .where(eq(projects.id, data.projectId));
      if (!project || project.creatorId !== data.creatorId) {
        return NextResponse.json({ error: "This project is no longer available." }, { status: 404 });
      }
      projectTitle = project.title;
    }

    const purchaseUrl = await createWhopCheckout({ ...data, creatorName: creator.name, projectTitle });
    return NextResponse.json({ purchase_url: purchaseUrl, url: purchaseUrl });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Check your support details." }, { status: 400 });
    }
    console.error("[checkout] failed:", error);
    const message = error instanceof Error ? error.message : "Whop could not start checkout.";
    const friendly = /renewal plan|product details/i.test(message)
      ? "Monthly support could not be created. Check the Whop product configured for renewals."
      : /not configured/i.test(message)
        ? message
        : "Whop could not start checkout. Please try again.";
    return NextResponse.json({ error: friendly }, { status: 502 });
  }
}
