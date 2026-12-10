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


function firstName(full?: string | null) {
  const name = (full ?? "").trim();
  return name ? name.split(/\s+/)[0] : "";
}

function clip(value: string, max: number) {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max).trim() : clean;
}

/**
 * What supporters see on the Whop checkout page.
 * General support is named for the CREATOR; project support is named for the PROJECT.
 * Examples: "Support David Chi", "Support: My New Album", "Monthly: David Chi".
 */
function checkoutTitles(input: CheckoutInput) {
  const creator = clip(input.creatorName ?? "", 80) || "this creator";
  const creatorFirst = firstName(creator) || creator;
  const project = clip(input.projectTitle ?? "", 80);

  if (input.membership) {
    return {
      // Product title drives Whop's "Subscribe to …" heading for renewals.
      productTitle: clip(`Monthly support for ${creator}`, 80),
      variantTitle: clip(`Monthly: ${creatorFirst}`, 30),
      description: clip(`Monthly support for ${creator} on SupportBay.`, 200),
    };
  }
  if (project) {
    return {
      productTitle: clip(`Support: ${project}`, 80),
      variantTitle: clip(`Support: ${project}`, 120),
      description: clip(`Support the project “${project}” by ${creator} on SupportBay.`, 200),
    };
  }
  return {
    productTitle: clip(`Support ${creator}`, 80),
    variantTitle: clip(`Support ${creator}`, 120),
    description: clip(`Support ${creator} on SupportBay.`, 200),
  };
}

async function getOrCreateSupportProduct(companyId: string, preferredTitle: string, description: string) {
  const configured = process.env.WHOP_PRODUCT_ID?.trim();
  // An explicitly configured product always wins (self-hosted operators may pin one).
  if (configured && !preferredTitle) return configured;

  // Renewal variants require product details, and Whop heads the checkout with
  // the PRODUCT title ("Subscribe to …"). So each monthly checkout gets/reuses
  // a product named for its creator — general support shows the creator,
  // never the generic platform name.
  try {
    const products = await whop.products.list({ account_id: companyId });
    const existing = (products.data ?? []).find((prod: any) => prod?.title === preferredTitle);
    if (existing?.id) return existing.id as string;
  } catch {
    // Fall through to create.
  }

  const product = await whop.products.create({
    account_id: companyId,
    title: preferredTitle,
    description,
    visibility: "hidden",
  } as any);
  return (product as any).id as string;
}

export async function createWhopCheckout(input: CheckoutInput) {
  const companyId = process.env.WHOP_COMPANY_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!process.env.WHOP_API_KEY || !companyId || !appUrl) {
    throw new Error("Whop checkout is not configured. Add WHOP_API_KEY, WHOP_COMPANY_ID and NEXT_PUBLIC_APP_URL.");
  }

  const price = input.amountCents / 100;
  const titles = checkoutTitles(input);
  const productId = input.membership ? await getOrCreateSupportProduct(companyId, titles.productTitle, titles.description) : undefined;

  const checkout = await whop.checkoutConfigurations.create({
    account_id: companyId,
    mode: "payment",
    redirect_url: `${appUrl.replace(/\/$/, "")}/thank-you`,
    metadata: {
      creatorId: input.creatorId,
      ...(input.projectId ? { projectId: input.projectId } : {}),
      ...(input.membership ? { kind: "membership" } : { kind: "donation" }),
      creatorName: input.creatorName ?? "",
      ...(input.projectTitle ? { projectTitle: input.projectTitle } : {}),
      checkoutTitle: titles.variantTitle,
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
          title: titles.variantTitle,
          description: titles.description,
          visibility: "hidden",
        } as any
      : {
          account_id: companyId,
          billing_type: "one_time",
          initial_price: price,
          currency: "usd",
          title: titles.variantTitle,
          description: titles.description,
          visibility: "hidden",
        } as any,
  } as any);

  const purchaseUrl = (checkout as any)?.purchase_url as string | undefined;
  if (!purchaseUrl) throw new Error("Whop did not return a checkout URL.");
  return purchaseUrl;
}
