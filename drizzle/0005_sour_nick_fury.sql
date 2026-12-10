ALTER TABLE "donations" ADD COLUMN "creator_name" varchar(100);--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN "supporter_user_id" text;--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN "payment_type" varchar(20) DEFAULT 'donation' NOT NULL;--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN "whop_membership_id" text;--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN "validated_at" timestamp;--> statement-breakpoint
ALTER TABLE "payout_requests" ADD COLUMN "whop_transfer_id" text;--> statement-breakpoint
ALTER TABLE "payout_requests" ADD COLUMN "whop_payout_id" text;--> statement-breakpoint
ALTER TABLE "payout_requests" ADD COLUMN "paid_at" timestamp;