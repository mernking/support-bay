# SupportBay
![](image.png)
An open-source donation/support platform (similar to Ko-fi / Buy Me a Coffee) powered by [Whop](https://whop.com) as the payment processor.

SupportBay ships in two modes:

- **SaaS (hosted by us):** every creator who registers checks out through the platform Whop company. Money settles in that one Whop account, and SupportBay's database keeps the ledger — who paid, how much, for which creator/project, and when Whop validated it. Creators track totals in **Analytics** and **Payments**, and request a payout; the platform then pays them out from Whop automatically (immediate transfer when a payout destination is configured, otherwise the request stays queued until the destination is connected — never lost).
- **Self-hosted:** run your own copy with your own Whop keys/company. You are the only operator, so checkouts settle in your Whop account and payouts are simply your own Whop balance. Same code, same ledger.

## Features
- Public creator profiles (`/u/[username]`) with funding goals, profile picture and banner
- Creator project posts with optional banner images, optional funding goals, and public comments (creators can turn comments off)
- One-time donations and recurring monthly memberships via Whop
- Creator dashboard at `/dashboard/*`: overview, analytics, projects, memberships, payments, page settings
- Payments page: total paid, available balance, paid-out history, payout requests, and every contribution record (payer + creator + project + validated amount)
- Supporter messages, embeds, analytics
- Image uploads with built-in cropping (profile picture and banner) via Supabase Storage

## How payments work (important)
1. A supporter checks out through Whop (one-time or monthly renewal). Monthly plans are created as proper Whop renewal variants (`billing_type: "renewal"`, 30-day period).
2. Whop sends a **signed** webhook (`payment.succeeded`) — the app verifies it with the Whop SDK's Standard Webhooks helper before trusting anything.
3. The validated payment is written **once** (idempotent on the Whop payment ID) to the ledger with: payer name/email, creator name, amount, project (if any), payment type (`donation`/`membership`), Whop payment/membership IDs, and validation time.
4. Creator goals and project goals update from that same ledger row, so dashboard, analytics, and public pages always agree.
5. Creators request payouts from **Payments**. Available balance = paid total − already-requested − already-paid-out. With a payout destination configured (`WHOP_PAYOUT_DESTINATION_ID` or the creator's connected `whopCompanyId`), the amount is transferred immediately via the Whop Transfers API and flips to *Paid out* when Whop confirms (`transfer.completed`).

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind
- PostgreSQL + Drizzle ORM
- Clerk (authentication)
- Supabase Storage (profile/project images)
- Whop SDK (payments, webhooks, transfers)

## Setup
1. Copy `.env.example` to `.env.local` and fill in every value (see below).
2. `pnpm install`
3. `pnpm db:generate` then `pnpm db:migrate` (create and apply the database schema)
4. `pnpm dev`

To reset a **local development** database from scratch:
```sql
DROP SCHEMA public CASCADE; CREATE SCHEMA public; CREATE SCHEMA IF NOT EXISTS drizzle;
```
then `pnpm db:migrate`. Never run this against production data.

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` — Clerk keys (secret stays server-only)
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`
- `WHOP_API_KEY`, `WHOP_WEBHOOK_SECRET`, `WHOP_COMPANY_ID`, `WHOP_ENVIRONMENT` (`production`/`sandbox`)
- `WHOP_PRODUCT_ID` — optional existing Whop product for monthly plans (auto-created if blank)
- `WHOP_PAYOUT_DESTINATION_ID` — optional Whop user/account ID that receives immediate creator payouts
- `NEXT_PUBLIC_APP_URL` — public app URL (used for Whop redirect back to `/thank-you`)
- `SUPABASE_URL`, `SUPABASE_SECRETE` (or `SUPABASE_SECRET_KEY`), `SUPABASE_PUBLISHABLE_KEY` — Supabase Storage (server secret never reaches the browser)
- `SUPABASE_PROFILE_BUCKET` — optional, defaults to `creator-images` (must exist and be public)

## Security
See security headers in `next.config.ts`. All payment data is handled by Whop; card data is never stored. Webhooks are verified with Whop's signing secret (Standard Webhooks) before any ledger write. The Supabase secret/service key and Clerk secret key are server-only.

## License
MIT
