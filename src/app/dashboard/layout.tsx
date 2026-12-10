import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentCreator } from "@/lib/current-creator";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const creator = await getCurrentCreator();
  if (!creator) redirect("/sign-in");

  return <DashboardShell name={creator.profile.name} username={creator.profile.username}>{children}</DashboardShell>;
}
