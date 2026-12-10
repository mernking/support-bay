import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or } from "drizzle-orm";

export type CreatorRecord = typeof users.$inferSelect;

/** Find a local creator by Clerk ID or email. */
async function findByClerkOrEmail(clerkId: string, email: string | null) {
  const [byClerk] = await db.select().from(users).where(eq(users.clerkId, clerkId));
  if (byClerk) return byClerk;
  if (email) {
    const [byEmail] = await db.select().from(users).where(eq(users.email, email));
    if (byEmail) return byEmail;
  }
  return null;
}

async function uniqueUsername(base: string) {
  let username = base || "creator";
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.username, username));
    if (!taken) return username;
    username = `${base}-${attempt + 2}`.slice(0, 50);
  }
  return `${base}-${Date.now()}`.slice(0, 50);
}

/**
 * Resolve the signed-in Clerk user to a local SupportBay creator row.
 * Matched by clerk_id, then email (links pre-Clerk accounts in place), then
 * created once. Concurrent first loads are safe: inserts use onConflictDoNothing
 * and the row is re-read, so the dashboard never crashes on a race.
 */
export async function getCurrentCreator(): Promise<{ clerkUserId: string; profile: CreatorRecord } | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const clerkUser = await currentUser().catch(() => null);
  const email =
    clerkUser?.primaryEmailAddress?.emailAddress ??
    clerkUser?.emailAddresses?.[0]?.emailAddress ??
    null;

  const existing = await findByClerkOrEmail(userId, email);
  if (existing) {
    if (!existing.clerkId) {
      const [linked] = await db
        .update(users)
        .set({ clerkId: userId, updatedAt: new Date() })
        .where(eq(users.id, existing.id))
        .returning();
      return { clerkUserId: userId, profile: linked ?? existing };
    }
    return { clerkUserId: userId, profile: existing };
  }

  if (!email) return null;

  const fullName = [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ").trim();
  const rawBase =
    clerkUser?.username ||
    fullName.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") ||
    email.split("@")[0] ||
    "creator";
  const baseUsername = rawBase.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "creator";

  const [created] = await db
    .insert(users)
    .values({
      clerkId: userId,
      email,
      passwordHash: `clerk:${userId}`,
      name: fullName || email.split("@")[0],
      username: await uniqueUsername(baseUsername),
      avatarUrl: clerkUser?.imageUrl ?? null,
    })
    .onConflictDoNothing({ target: [users.clerkId] })
    .returning();

  const profile = created ?? (await findByClerkOrEmail(userId, email));
  return profile ? { clerkUserId: userId, profile } : null;
}
