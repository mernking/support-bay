# SupportBay — Setup & Running

## Project Overview
Open-source donation platform (Ko-fi/BMC alternative) powered by Whop as the payment processor.

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind
- PostgreSQL + Drizzle ORM
- NextAuth (credentials auth)
- Whop SDK for payments

## Environment Variables (.env.local)
```env
WHOP_API_KEY=apik_gcw42fCnZrqNx_C13344_C_51b9b752b492fd42a1fae53f954faaedf6609c0eb322eeb343ea903a3aa4c4
WHOP_COMPANY_ID=biz_qQIoE3EwKENVwt
WHOP_ENVIRONMENT=sandbox
NEXT_PUBLIC_APP_URL=https://localhost:3000
DATABASE_URL=postgresql://postgres@localhost:5432/myproject
AUTH_SECRET=Ki7olwTWctego0JkM5ZWxjGQzGQ7Tpo0CCUoPlwrdtg=
```

## Key Setup Steps
1. `pnpm install`
2. `pnpm drizzle-kit push` (apply schema to Postgres)
3. `pnpm dev` (starts at http://localhost:3000)
4. Create a sandbox key at: https://sandbox.whop.com/dashboard/biz_qQIoE3EwKENVwt/developer/
5. Replace `WHOP_API_KEY` in .env.local with the new key

## Routes
- `/` — SaaS landing page
- `/login`, `/signup` — Auth flow
- `/u/[username]` — Public creator profile + donation form
- `/dashboard` — Creator dashboard (overview, analytics, memberships, settings)
- `/dashboard/settings` — Profile + goal editing
- `/dashboard/analytics` — Stats + recent messages
- `/dashboard/memberships` — Active memberships list
- `/embed/[username]` — Embeddable widget
- `/legal/terms`, `/legal/privacy` — Legal docs
- `/api/auth/[...nextauth]` — NextAuth session management
- `/api/signup` — User registration
- `/api/checkout` — Create Whop checkout → returns `purchase_url`
- `/api/webhooks/whop` — Payment/membership webhook handler
- `/api/settings` — Save creator profile/goal

## Whop Integration Flow
1. Donor visits `/u/[username]` and enters donation amount
2. Frontend calls `POST /api/checkout` with `amountCents`, `creatorId`
3. Server creates Whop variant via `POST /api/v1/checkout_configurations`
4. Returns `purchase_url` — donor redirected to Whop payment page
5. After successful payment → Whop fires `payment.succeeded` webhook
6. Webhook handler updates DB: inserts donation record + updates creator's `goalCurrent`
7. Donor redirected to `/thank-you` (or custom return URL with `?payment=X&status=Y`)

## Key Fixes Applied
- ✅ Valid sandbox API key in `.env.local`
- ✅ `NEXT_PUBLIC_APP_URL=https://localhost:3000` (https required by Whop)
- ✅ `WHOP_ENVIRONMENT=sandbox` (sandbox keys ≠ production keys)
- ✅ `Api-Version-Date: 2026-12-08-5` (latest supported version)
- ✅ `purchase_url` read at top level from Whop response (not wrapped in `.data`)
- ✅ No duplicate `account_id`/`currency` in variant payload
- ✅ Removed `visibility: "hidden"` (uncertain Whop docs)
- ✅ Console logs added for tracing payments

## Git
- Commit: `97926fc` — "chore: initial SupportBay platform"
- Pushed to: `https://github.com/mernking/support-bay`
- 40 files tracked, 6847 insertions

## Running
```bash
pnpm install
pnpm dev  # http://localhost:3000
```