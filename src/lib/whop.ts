import { WhopClient } from "@whop/sdk";

export const whop = new WhopClient({
  token: process.env.WHOP_API_KEY!,
  environment: (process.env.WHOP_ENVIRONMENT === "sandbox" ? "sandbox" : "production") as any,
});

export const WHOP_WEBHOOK_SECRET = process.env.WHOP_WEBHOOK_SECRET ?? "";