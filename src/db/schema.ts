import { pgTable, text, timestamp, uuid, integer, boolean, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  goalTitle: text("goal_title"),
  goalTarget: integer("goal_target"),
  goalCurrent: integer("goal_current").default(0),
  whopCompanyId: text("whop_company_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const donations = pgTable("donations", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").notNull().references(() => users.id),
  supporterEmail: varchar("supporter_email", { length: 255 }),
  supporterName: varchar("supporter_name", { length: 100 }),
  amountCents: integer("amount_cents").notNull(),
  message: text("message"),
  whopPaymentId: text("whop_payment_id").unique(),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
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