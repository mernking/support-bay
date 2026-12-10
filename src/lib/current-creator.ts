import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export type CreatorRecord = typeof users.$inferSelect;

/**
 * Resolve the signed-in Clerk user to a local SupportBay creator row.
 * Existing rows are matched by clerk_id first, then by email (migration path
 * for NextAuth users), and linked in place so donations/projects stay attached.
 * A new row is created on first sign-in with a unique username.
 */
export async function getCurrentCreator(): Promise<{ clerkUserId: string; profile: CreatorRecord } | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const [byClerk] = await db.select().from(users).where(eq(users.clerkId, userId));
  if (byClerk) return { clerkUserId: userId, profile: byClerk };

  const clerkUser = await currentUser();
  const email = clerkUser?.emailAddresses?.[0]?.emailAddress ?? clerkUser?.primaryEmailAddress?.emailAddress;
  if (!email) return null;

  const [byEmail] = await db.select().from(users).where(eq(users.email, email));
  if (byEmail) {
    const [linked] = await db
      .update(users)
      .set({ clerkId: userId, updatedAt: new Date() })
      .where(eq(users.id, byEmail.id))
      .returning();
    return { clerkUserId: userId, profile: linked ?? byEmail };
  }

  const fullName = [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ").trim();
  const baseUsername =
    (clerkUser?.username || fullName.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || email.split("@")[0] || "creator")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .slice(0, 40) || "creator";

  let username = baseUsername;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.username, username));
    if (!taken) break;
    username = `${baseUsername}-${attempt + 2}`.slice(0, 50);
  }

  const [created] = await db
    .insert(users)
    .values({
      clerkId: userId,
      email,
      // Clerk owns credentials; keep a non-null placeholder for legacy column.
      passwordHash: `clerk:${userId}`,
      name: fullName || email.split("@")[0],
      username,
      avatarUrl: clerkUser?.imageUrl ?? null,
    })
    .returning();
  if (!created) return null;
  return { clerkUserId: userId, profile: created };
}
