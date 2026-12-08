import { NextRequest, NextResponse } from "next/server";
import { whop } from "@/lib/whop";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  creatorId: z.string().uuid(),
  projectId: z.string().uuid().optional(),
  amountCents: z.number().int().positive().min(100),
  message: z.string().max(500).optional(),
  anonymous: z.boolean().optional(),
  membership: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);
    const companyId = process.env.WHOP_COMPANY_ID;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!process.env.WHOP_API_KEY || !companyId || !appUrl) {
      return NextResponse.json({ error: "Checkout is not configured. Check the Whop and app URL settings." }, { status: 503 });
    }

    if (data.projectId) {
      if (data.membership) {
        return NextResponse.json({ error: "Project support is a one-time contribution." }, { status: 400 });
      }
      const [project] = await db.select({ id: projects.id, creatorId: projects.creatorId }).from(projects).where(eq(projects.id, data.projectId));
      if (!project || project.creatorId !== data.creatorId) {
        return NextResponse.json({ error: "This project is no longer available." }, { status: 404 });
      }
    }

    const checkout = await whop.checkoutConfigurations.create({
      account_id: companyId,
      mode: "payment",
      currency: "usd",
      metadata: {
        creatorId: data.creatorId,
        ...(data.projectId ? { projectId: data.projectId } : {}),
        message: data.message ?? "",
        anonymous: String(data.anonymous ?? false),
      },
      redirect_url: new URL("/thank-you", appUrl).toString(),
      variant: {
        account_id: companyId,
        billing_type: data.membership ? "renewal" : "one_time",
        currency: "usd",
        initial_price: data.amountCents / 100,
        renewal_price: data.membership ? data.amountCents / 100 : undefined,
        billing_period: data.membership ? 30 : undefined,
        title: data.membership ? "Monthly Support" : "One-time Support",
        visibility: "hidden",
      },
    });

    return NextResponse.json({ url: checkout.purchase_url });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message ?? "Check your support details." }, { status: 400 });
    }
    console.error("Whop checkout creation failed:", err);
    return NextResponse.json({ error: "Whop could not start checkout. Please try again." }, { status: 502 });
  }
}
