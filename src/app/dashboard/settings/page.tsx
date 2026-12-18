import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { SettingsForm } from "@/components/dashboard/settings-form";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const [dbUser] = await db.select().from(users).where(eq(users.id, user.id));
  if (!dbUser) redirect("/sign-in");

  return (
    <div className="dash-page">
      <div className="dash-heading"><div><p className="dash-overline">Your creator space</p><h1 className="dash-title">Page settings</h1><p className="dash-summary">Make your creator page feel like you.</p></div></div>
      <SettingsForm name={dbUser.name} bio={dbUser.bio ?? ""} goalTitle={dbUser.goalTitle ?? ""} goalTarget={dbUser.goalTarget} username={dbUser.username} avatarUrl={dbUser.avatarUrl} bannerUrl={dbUser.bannerUrl} />
    </div>
  );
}
