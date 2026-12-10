# Whop SDK Research & Integration Notes

## Authentication
- SDK uses `WhopClient({ token: process.env.WHOP_API_KEY! })`
- `token` field maps to `BearerAuthProvider.TOKEN_PARAM = "token"` (per SDK source)
- Environment: `sandbox` → `WhopEnvironment.Sandbox`, anything else → `Production`
- Keys are environment-specific: sandbox ≠ production (share no accounts, keys, products, webhooks)
- Keys created at: `https://sandbox.whop.com/dashboard/developer` or `https://whop.com/dashboard/developer`

## Checkout Creation API
- Endpoint: `POST https://sandbox-api.whop.com/api/v1/checkout_configurations`
- Requires `Authorization: Bearer <WHOP_API_KEY>` header
- Requires `Api-Version-Date` header (format: `YYYY-MM-DD`, e.g., `2026-12-10`)
- Body: `Whop.CreateCheckoutConfigurationsRequest` shape

### Required Fields (from SDK type `CreateCheckoutConfigurationsRequest`):
- `account_id` — your business ID, prefixed `biz_` (e.g., `biz_qQIoE3EwKENVwt`)
- `mode` — `"payment"` for one-time, `"setup"` for recurring
- `currency` — `"usd"` (or other ISO 4217)
- `redirect_url` — must start with `https://` (redirect after payment)
- `variant` — the pricing variant (required for creating checkout)

### Variant Shape (from SDK):
Key fields for "pay what you want":
- `billing_type` — `"one_time"` or `"renewal"`
- `currency` — ISO currency code
- `initial_price` — the price charged (for "pay what you want", this would be the donor's chosen amount)
- `title` — display name
- `visibility` — `"hidden"`, `"visible"`, `"archived"`, `"quick_link"`
- `product_id` — optional, prefixed `prod_`
- `billing_period` — e.g., `30` for monthly
- `renewal_price` — for recurring variants
- `expiration_days` — for expiration-based variants
- `three_ds_level` — 3DS challenge behavior
- `payment_method_configuration` — enabled/disabled payment types
- `stock` — unlimited/stock count
- `trial_period_days` — free trial before first charge

## Webhook Events
- `payment.succeeded` — payment completed successfully
- `payment.failed` — payment failed
- `membership.went_valid` / `membership.activated` — membership started
- `membership.went_invalid` / `membership.deactivated` — membership ended

Webhook signature: HMAC SHA256 of body using `WHOP_WEBHOOK_SECRET`. Verified per `whop.webhooks.verify(body, signature)` or manually via `crypto.createHmac("sha256", secret).update(body).digest("hex")`.

## Database Schema (already in project)
- `donations` table: `creatorId`, `supporterEmail`, `supporterName`, `amountCents`, `message`, `whopPaymentId`, `status`, `isAnonymous`, `createdAt`
- `users` table: `id`, `email`, `passwordHash`, `name`, `username`, `bio`, `goalTitle`, `goalTarget`, `goalCurrent`, `whopCompanyId`, `createdAt`, `updatedAt`
- On `payment.succeeded`: insert `donations` row, update `users.goalCurrent += amountCents`

## Key Learnings from Errors
1. **"Authentication failed" (401)** — Invalid/wrong-environment API key. Must use sandbox key in sandbox mode, production key in production mode.
2. **"redirect URL must start with https://"** — `NEXT_PUBLIC_APP_URL` must use `https://` (not `http://localhost`)
3. **"The redirect URL must be a valid URL"** — same as above, must be full https URL
3. **Checkout creation fails** — Must provide valid `account_id`, `mode`, `currency`, and `variant` shape

## "Pay What You Want" Flow
1. Creator sets up a Whop product/variant in sandbox
2. Donor goes to checkout page
3. Donor enters amount (could be $0.01, $5, $100, etc.)
4. Checkout creation uses the donor's amount as `variant.initial_price`
5. On `payment.succeeded`: webhook fires, database inserts donation with donor's amount, updates creator's goal progress
6. Donor redirected to `redirect_url` (e.g., `/thank-you`)

## Next Steps
1. Create a product/variant in Whop sandbox dashboard
2. Note the `product_id` and `variant_id` (prefixed `plan_`)
3. Update the checkout creation to use the proper variant
4. Test the full flow: create checkout → redirect to Whop payment page → payment succeeds → webhook → database updated → donor sees thank you