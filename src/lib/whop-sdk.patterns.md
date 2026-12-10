# Whop SDK Patterns — Accept Payments (per docs.whop.com)

## 1. Create a Product (Dashboard)
- Go to Dashboard > Products
- Create a new product
- Set `plan_type: "one_time"` (for donations)
- Note the generated `product_id` (prefixed `prod_`)

## 2. Create a Variant (Server-side API)
- **Endpoint**: `POST https://api.whop.com/api/v1/variants/create` (sandbox: `sandbox-api.whop.com`)
- **Required headers**:
  - `Authorization: Bearer <WHOP_API_KEY>`
  - `Api-Version-Date: YYYY-MM-DD` (today's date)
- **Required body fields**:
  - `account_id`: your business ID, prefixed `biz_` (e.g., `biz_qQIoE3EwKENVwt`)
  - `product_id`: the product ID from step 1 (prefixed `prod_`)
  - `initial_price`: the base price (number in USD)
  - `plan_type`: `"one_time"` for donations
  - `currency`: `"usd"` (or other ISO 4217)
  - `visibility`: `"hidden"`, `"visible"`, `"archived"`, `"quick_link"` (recommended: `"hidden"` for donations)
  - `billing_type`: `"one_time"` (matches `plan_type`)
  - Optional: `description`, `expiration_days`, `three_ds_level`, `payment_method_configuration`, `stock`, `trial_period_days`

- **Response**: `{ data: { variant_id: "plan_xxxxx", purchase_url: "https://...", ... } }`

## 3. Donor Flow
1. Creator serves `/u/[username]` with a "Donate" button
2. On click, frontend calls `/api/checkout` (or uses the `purchase_url` directly)
3. Server creates a variant → gets `purchase_url`
4. Redirect donor to `purchase_url` (Whop-hosted payment page)
5. Donor enters amount, pays with card
6. Whop redirects donor to `returnUrl` with `?payment=X&status=Y`

## 4. Webhook Fulfillment (Server-side only)
- Listen for `payment.succeeded` webhook events
- **Never** trust the `status` from the redirect URL alone — always verify via webhook
- Webhook payload includes:
  - `payment.id` — the payment ID
  - `amount` — the amount charged
  - `metadata` — any metadata sent during variant creation
  - `user` — the payer's info
- Fulfillment steps:
  - Record the donation in your database
  - Update the creator's goal progress
  - Send a supporter message notification if applicable
  - Show thank-you state to the donor

## 5. Return URL Pattern
- Specify a `returnUrl` when creating the variant
- Whop appends `?payment={payment_id}&status={succeeded|failed|canceled}`
- Your thank-you page should:
  1. Read the `status` query parameter
  2. Only show "Thank you" if `status === "succeeded"`
  3. Optionally show the payment amount and donor message

## 6. Key: Environment Separation
- **Sandbox**: `https://sandbox-api.whop.com`, keys from `https://sandbox.whop.com/dashboard/developer`, SDK env `Sandbox`
- **Production**: `https://api.whop.com`, keys from `https://whop.com/dashboard/developer`, SDK env `Production`
- **Never mix**: Two environments share no accounts, keys, products, or webhooks
- Keys look identical but are environment-specific — always use the matching environment

## 7. "Pay What You Want" Adaptation
- The donor's entered amount becomes the `initial_price` of the variant
- Create a variant per-donation (or use a fixed-price variant and override via metadata)
- The `purchase_url` will charge the amount specified at checkout time
- Track the amount in your database metadata field