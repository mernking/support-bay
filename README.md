# SupportBay
![](image.png)
An open-source donation/support platform (similar to Ko-fi / Buy Me a Coffee) powered by [Whop](https://whop.com) as the payment processor.

## Features
- Public creator profiles (`/u/[username]`) with funding goals
- Creator project posts with optional funding goals and public comments
- One-time donations and recurring memberships via Whop
- Creator dashboard at `/dashboard/*`
- Supporter messages, embeds, analytics

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind
- PostgreSQL + Drizzle ORM
- NextAuth (credentials)
- Whop SDK

## Setup
1. Copy `.env.example` to `.env.local` and fill in every value, especially `DATABASE_URL` with a reachable PostgreSQL connection string.
2. `pnpm install`
3. `pnpm db:generate` then `pnpm db:migrate` (create and apply the database schema)
4. `pnpm dev`

## Environment Variables
- `DATABASE_URL`
- `AUTH_SECRET` (generate with `openssl rand -base64 33`), `NEXTAUTH_URL`
- `WHOP_API_KEY`, `WHOP_WEBHOOK_SECRET`, `WHOP_COMPANY_ID`, `WHOP_ENVIRONMENT`
- `NEXT_PUBLIC_APP_URL`

## Security
See security headers in `next.config.ts`. All payment data handled by Whop; we never store card data.

## License
MIT
