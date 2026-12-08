import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user] = await db.select({ name: users.name, username: users.username }).from(users).where(eq(users.id, session.user.id));
  if (!user) redirect("/login");

  return <DashboardShell name={user.name} username={user.username}>{children}</DashboardShell>;
}
