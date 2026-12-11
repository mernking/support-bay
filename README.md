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
Copy `.env.example` to `.env.local` and fill in every required value. **Required** = the app cannot run that feature without it. Optional vars have safe defaults noted below.

| Variable | Required | Where to get it | Notes |
|---|---|---|---|
| `DATABASE_URL` | ✅ Yes | Any PostgreSQL. Local: your Postgres install (e.g. `postgresql://user:pass@localhost:5432/supportbay`). Hosted: [Neon](https://neon.tech), [Supabase](https://supabase.com/dashboard), [Railway](https://railway.app), [Render](https://render.com) — copy the connection string from the project's dashboard. | Used by Drizzle for all app data. Migrations must be applied (`pnpm db:migrate`) wherever this points. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ Yes | [Clerk Dashboard](https://dashboard.clerk.com) → your application → **API keys** → Publishable key (`pk_test_…` / `pk_live_…`). | Safe to expose in the browser. Used by `ClerkProvider`. |
| `CLERK_SECRET_KEY` | ✅ Yes | Same Clerk Dashboard page → **Secret key** (`sk_test_…` / `sk_live_…`). | **Server-only. Never commit, never prefix with `NEXT_PUBLIC_`.** |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Optional | — | Defaults to `/sign-in` in this app. Set if you move the sign-in route. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Optional | — | Defaults to `/sign-up` in this app. Set if you move the sign-up route. |
| `WHOP_API_KEY` | ✅ Yes (payments) | [Whop Dashboard](https://whop.com/dashboard/developer) → your company → **API keys**. Production keys: [whop.com/dashboard/developer](https://whop.com/dashboard/developer); sandbox keys: [sandbox.whop.com/dashboard/developer](https://sandbox.whop.com/dashboard/developer). | Server-only. The two environments share no keys — never mix them. |
| `WHOP_COMPANY_ID` | ✅ Yes (payments) | Whop Dashboard → your business/company → Settings; IDs look like `biz_xxxxxxxxxxxxxx`. | The account checkouts settle into. In SaaS mode this is the platform company; self-hosted uses your own. |
| `WHOP_ENVIRONMENT` | ✅ Yes (payments) | — | `production` or `sandbox`. Must match which Whop keys/company above you use. |
| `WHOP_WEBHOOK_SECRET` | ✅ Yes (webhooks) | Whop Dashboard → Developer → **Webhooks** → your endpoint → signing secret (`ws_…`). Create an endpoint pointing at `https://YOUR-DOMAIN/api/webhooks/whop` subscribed to `payment.succeeded`, `membership.went_valid`, `membership.went_invalid`. | Verified with the Whop SDK's `unwrapWebhook` helper before any payment is recorded. Also accepted as `WHOP_WEBHOOK_SECRETE` (legacy spelling). |
| `NEXT_PUBLIC_APP_URL` | ✅ Yes | — | Your public base URL, e.g. `http://localhost:3000` locally or `https://your-domain.com` in production. Whop redirects supporters back to `$NEXT_PUBLIC_APP_URL/thank-you` after checkout. |
| `WHOP_PRODUCT_ID` | Optional | Whop Dashboard → Products. | Existing product used for monthly renewal plans. Leave blank to auto-create/reuse “SupportBay Monthly Support”. |
| `WHOP_PAYOUT_DESTINATION_ID` | Optional | Whop Dashboard → users/accounts IDs (`user_…` / `biz_…`). | When set, creator payout requests transfer instantly via the Whop Transfers API. Blank = requests queue until an admin pays them from Whop. |
| `SUPABASE_URL` | ✅ Yes (uploads) | [Supabase Dashboard](https://supabase.com/dashboard) → your project → **Settings → API** → Project URL (`https://<ref>.supabase.co`). | Also accepted as `NEXT_PUBLIC_SUPABASE_URL`. |
| `SUPABASE_SECRETE` | ✅ Yes (uploads) | Supabase Dashboard → project → **Settings → API** → `service_role` secret key (legacy) or a secret API key. | **Server-only.** Also accepted as `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET`. Never expose in client code. |
| `SUPABASE_PUBLISHABLE_KEY` | Optional | Supabase Dashboard → project → **Settings → API** → publishable/anon key. | Reserved for future client-side Supabase reads; uploads go through the server. |
| `SUPABASE_PROFILE_BUCKET` | Optional | Supabase Dashboard → **Storage** → create the bucket (public). | Defaults to `creator-images`. Profile pictures, banners, and project images live here. |
| `DANGEROUSLY_DEPLOY_MALWARE_WHOP_SDK` | Vercel only | — | Set to `1` in Vercel (already in `vercel.json`) while `whop-sdk@0.0.1-security` remains in dependencies, per Vercel's MAL-2026-1215 block. Remove only if you also remove that package. |

### Quick checklist by feature
- **Run the site at all:** `DATABASE_URL`, Clerk keys.
- **Accept payments:** + Whop keys/company/environment, `NEXT_PUBLIC_APP_URL`, webhook endpoint + secret.
- **Upload images:** + `SUPABASE_URL`, `SUPABASE_SECRETE`, public `creator-images` bucket.
- **Monthly subscriptions:** work out of the box (product auto-created) or set `WHOP_PRODUCT_ID`.
- **Instant creator payouts:** set `WHOP_PAYOUT_DESTINATION_ID` (or connect each creator's own Whop company).

> **Clerk on Vercel (`*.vercel.app`) — read this before deploying.** The Clerk SDK auto-enables its Frontend API proxy on Vercel production hostnames when the publishable key is **live** (`pk_live_…`), loading ClerkJS from `https://<your-domain>/__clerk/...`. This app handles that in `src/proxy.ts` (`frontendApiProxy: { enabled: true, path: "/__clerk" }` + a `/__clerk/(.*)` matcher). Two failure modes to recognize:
> - **`Refused to execute script … MIME type ('text/html')`** — the proxy path returned your app's HTML. The middleware/proxy was not intercepting `/__clerk`.
> - **`GET /__clerk/v1/environment … 401` + `dev_browser_unauthenticated`** — the proxy reached Clerk, but you deployed **development (`pk_test_…`/`sk_test_…`) keys**. Dev instances only authenticate browsers from localhost. Fix: in the [Clerk Dashboard](https://dashboard.clerk.com) promote/create a **production instance** for your app, copy its live keys into Vercel (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_…`, `CLERK_SECRET_KEY=sk_live_…`), and redeploy. Local development keeps using test keys.
>

## Security
See security headers in `next.config.ts`. All payment data is handled by Whop; card data is never stored. Webhooks are verified with Whop's signing secret (Standard Webhooks) before any ledger write. The Supabase secret/service key and Clerk secret key are server-only.

## License
MIT
