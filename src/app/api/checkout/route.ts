import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  creatorId: z.string().uuid(),
  amountCents: z.number().int().positive().min(100),
  message: z.string().max(500).optional(),
  anonymous: z.boolean().default(false),
  membership: z.boolean().default(false),
});

// Build the Whop variant payload per Whop SDK docs
// Only include fields needed in the variant — account_id and currency are set at
// the top level, not duplicated inside variant.
function buildVariantPayload(amountCents: number, membership: boolean) {
  const price = amountCents / 100;
  return {
    billing_type: membership ? "renewal" : "one_time",
    currency: "usd",
    initial_price: price,
    // Do NOT include: visibility, title (set by Whop dashboard),
    // or account_id / currency (set at top level)
    renewal_price: membership ? price : undefined,
    billing_period: membership ? 30 : undefined,
    title: membership ? "Monthly Support" : "One-time Support",
  };
}

// Build the API request per Whop docs (quickstart pattern)
function buildRequestBody(
  amountCents: number,
  membership: boolean,
  creatorId: string,
  message: string,
  anonymous: boolean
) {
  return {
    account_id: process.env.WHOP_COMPANY_ID!,
    mode: "payment",
    currency: "usd",
    redirect_url: `${process.env.NEXT_PUBLIC_APP_URL}/thank-you`,
    variant: buildVariantPayload(amountCents, membership),
    metadata: {
      creatorId,
      message: message ?? "",
      anonymous: anonymous ? "true" : "false",
    },
  };
}

function getApiBaseUrl(): string {
  return process.env.WHOP_ENVIRONMENT === "sandbox"
    ? "https://sandbox-api.whop.com"
    : "https://api.whop.com";
}

export async function POST(req: NextRequest) {
  try {
    console.log("[checkout] request received");

    const body = await req.json();
    console.log("[checkout] request body:", body);

    const data = schema.parse(body);

    console.log("[checkout] parsed data:", {
      creatorId: data.creatorId,
      amountCents: data.amountCents,
      membership: data.membership,
    });

    const companyId = process.env.WHOP_COMPANY_ID;
    const apiKey = process.env.WHOP_API_KEY;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    const env = process.env.WHOP_ENVIRONMENT;

    if (!apiKey) {
      console.log("[checkout] missing WHOP_API_KEY");
      return NextResponse.json(
        { error: "Whop is not configured. Contact the admin." },
        { status: 503 }
      );
    }

    if (!companyId) {
      console.log("[checkout] missing WHOP_COMPANY_ID");
      return NextResponse.json(
        { error: "Whop is not configured. Contact the admin." },
        { status: 503 }
      );
    }

    if (!appUrl) {
      console.log("[checkout] missing NEXT_PUBLIC_APP_URL");
      return NextResponse.json(
        { error: "Whop is not configured. Contact the admin." },
        { status: 503 }
      );
    }

    console.log("[checkout] env vars present:", {
      hasApiKey: !!apiKey,
      hasCompanyId: !!companyId,
      hasAppUrl: !!appUrl,
      env,
    });

    // Whop requires Api-Version-Date header — use the latest supported: 2026-12-08-5
    const supportedDates = [
      "2026-12-08-5",
      "2026-12-08-4",
      "2026-12-08-3",
      "2026-12-08-2",
      "2026-12-08-1",
      "2026-12-08",
    ];
    const apiVersionDate = supportedDates[0]; // use newest supported
    console.log("[checkout] apiVersionDate:", apiVersionDate);

    // Build the request URL based on environment
    const baseUrl = env === "sandbox" ? "https://sandbox-api.whop.com" : "https://api.whop.com";
    const url = `${baseUrl}/api/v1/checkout_configurations`;
    console.log("[checkout] API URL:", url);

    const requestBody = buildRequestBody(
      data.amountCents,
      data.membership,
      data.creatorId,
      data.message ?? "",
      data.anonymous
    );

    console.log("[checkout] request body:", JSON.stringify(requestBody, null, 2));

    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Api-Version-Date": apiVersionDate,
      },
      body: JSON.stringify(requestBody),
    });

    console.log("[checkout] response status:", resp.status);
    console.log("[checkout] response headers:", Object.fromEntries(resp.headers.entries()));

    const checkoutData = await resp.json();
    console.log("[checkout] response data:", checkoutData);

    if (!resp.ok) {
      const msg = checkoutData.error?.message ?? `Whop error: ${resp.status}`;
      console.log("[checkout] error message:", msg);
      return NextResponse.json({ error: msg }, { status: resp.status });
    }

    // WHOP QUICKSTART PATTERN: purchase_url is at the top level, NOT wrapped in .data
    // { purchase_url: "https://..." }
    console.log("[checkout] success, purchase_url:", checkoutData.purchase_url);
    return NextResponse.json({ purchase_url: checkoutData.purchase_url });
  } catch (err: any) {
    console.error("[checkout] error:", err);
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create checkout" }, { status: 502 });
  }
}