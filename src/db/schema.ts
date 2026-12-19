import { pgTable, text, timestamp, uuid, integer, boolean, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkId: text("clerk_id").unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  bannerUrl: text("banner_url"),
  goalTitle: text("goal_title"),
  goalTarget: integer("goal_target"),
  goalCurrent: integer("goal_current").default(0),
  whopCompanyId: text("whop_company_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  title: varchar("title", { length: 120 }).notNull(),
  body: text("body").notNull(),
  imageUrl: text("image_url"),
  goalTarget: integer("goal_target"),
  goalCurrent: integer("goal_current").default(0),
  commentsEnabled: boolean("comments_enabled").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const projectComments = pgTable("project_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  authorName: varchar("author_name", { length: 80 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const donations = pgTable("donations", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
  supporterEmail: varchar("supporter_email", { length: 255 }),
  creatorName: varchar("creator_name", { length: 100 }),
  supporterName: varchar("supporter_name", { length: 100 }),
  supporterUserId: text("supporter_user_id"),
  amountCents: integer("amount_cents").notNull(),
  refundedCents: integer("refunded_cents").default(0).notNull(),
  message: text("message"),
  whopPaymentId: text("whop_payment_id").unique(),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
  paymentType: varchar("payment_type", { length: 20 }).default("donation").notNull(),
  whopMembershipId: text("whop_membership_id"),
  validatedAt: timestamp("validated_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const memberships = pgTable("memberships", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  supporterEmail: varchar("supporter_email", { length: 255 }).notNull(),
  tier: varchar("tier", { length: 50 }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  whopMembershipId: text("whop_membership_id").unique(),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  cancelledAt: timestamp("cancelled_at"),
  expiresAt: timestamp("expires_at"),
});

export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  donationId: uuid("donation_id").references(() => donations.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const embeds = pgTable("embeds", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  type: varchar("type", { length: 20 }).notNull(),
  theme: varchar("theme", { length: 20 }).default("light").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const payoutRequests = pgTable("payout_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  amountCents: integer("amount_cents").notNull(),
  status: varchar("status", { length: 20 }).default("requested").notNull(),
  note: text("note"),
  whopTransferId: text("whop_transfer_id"),
  whopPayoutId: text("whop_payout_id"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
