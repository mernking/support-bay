import { NextRequest, NextResponse } from "next/server";
import { whop } from "@/lib/whop";
import { z } from "zod";

const schema = z.object({
  creatorId: z.string().uuid(),
  amountCents: z.number().int().positive().min(100),
  message: z.string().max(500).optional(),
  anonymous: z.boolean().optional(),
  membership: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    const checkout = await whop.checkoutConfigurations.create({
      account_id: process.env.WHOP_COMPANY_ID!,
      mode: "payment",
      currency: "usd",
      metadata: {
        creatorId: data.creatorId,
        message: data.message ?? "",
        anonymous: String(data.anonymous ?? false),
      },
      redirect_url: `${process.env.NEXT_PUBLIC_APP_URL}/thank-you`,
      variant: {
        account_id: process.env.WHOP_COMPANY_ID!,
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
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Checkout failed" }, { status: 400 });
  }
}