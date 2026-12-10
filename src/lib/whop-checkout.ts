import "server-only";
import { whop } from "@/lib/whop";

/**
 * SaaS note: checkout money lands in the single platform Whop company
 * (WHOP_COMPANY_ID). Per-creator connected accounts would require the
 * creator's own biz_/prod_ ids; until creator onboarding exists, every
 * creator/product detail is carried in metadata and fulfilled from
 * payment.succeeded, and analytics/payout requests track what each
 * creator has earned for later disbursement.
 */

type CheckoutInput = {
  amountCents: number;
  membership: boolean;
  creatorId: string;
  creatorName?: string | null;
  projectId?: string | null;
  projectTitle?: string | null;
  message?: string;
  anonymous?: boolean;
};

let cachedProductId: string | null = null;

async function getOrCreateSupportProduct(companyId: string) {
  const configured = process.env.WHOP_PRODUCT_ID?.trim();
  if (configured) return configured;
  if (cachedProductId) return cachedProductId;

  // Renewal variants require product details. Reuse a dedicated product so
  // monthly plans can be created without asking the supporter for anything.
  try {
    const products = await whop.products.list({ account_id: companyId });
    const existing = (products.data ?? []).find((p: any) => p?.title === "SupportBay Monthly Support");
    if (existing?.id) {
      cachedProductId = existing.id;
      return existing.id;
    }
  } catch {
    // Fall through to create.
  }

  const product = await whop.products.create({
    account_id: companyId,
    title: "SupportBay Monthly Support",
    description: "Monthly support for creators on SupportBay.",
    visibility: "hidden",
  } as any);
  cachedProductId = (product as any).id as string;
  return cachedProductId;
}

export async function createWhopCheckout(input: CheckoutInput) {
  const companyId = process.env.WHOP_COMPANY_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!process.env.WHOP_API_KEY || !companyId || !appUrl) {
    throw new Error("Whop checkout is not configured. Add WHOP_API_KEY, WHOP_COMPANY_ID and NEXT_PUBLIC_APP_URL.");
  }

  const price = input.amountCents / 100;
  const productId = input.membership ? await getOrCreateSupportProduct(companyId) : undefined;

  const checkout = await whop.checkoutConfigurations.create({
    account_id: companyId,
    mode: "payment",
    redirect_url: `${appUrl.replace(/\/$/, "")}/thank-you`,
    metadata: {
      creatorId: input.creatorId,
      ...(input.projectId ? { projectId: input.projectId } : {}),
      ...(input.membership ? { kind: "membership" } : { kind: "donation" }),
      message: input.message ?? "",
      anonymous: String(input.anonymous ?? false),
    },
    variant: input.membership
      ? {
          account_id: companyId,
          product_id: productId,
          billing_type: "renewal",
          billing_period: 30,
          renewal_price: price,
          currency: "usd",
          title: "Monthly Support",
          visibility: "hidden",
        } as any
      : {
          account_id: companyId,
          billing_type: "one_time",
          initial_price: price,
          currency: "usd",
          title: input.projectTitle ? `Support: ${input.projectTitle}`.slice(0, 120) : "One-time Support",
          visibility: "hidden",
        } as any,
  } as any);

  const purchaseUrl = (checkout as any)?.purchase_url as string | undefined;
  if (!purchaseUrl) throw new Error("Whop did not return a checkout URL.");
  return purchaseUrl;
}
