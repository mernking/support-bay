import { getCurrentCreator } from "@/lib/current-creator";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { SettingsForm } from "@/components/dashboard/settings-form";

export default async function SettingsPage() {
  const creator = await getCurrentCreator();
  if (!creator) redirect("/sign-in");
  const [user] = await db.select().from(users).where(eq(users.id, creator.profile.id));
  if (!user) redirect("/sign-in");

  return (
    <div className="dash-page">
      <div className="dash-heading"><div><p className="dash-overline">Your creator space</p><h1 className="dash-title">Page settings</h1><p className="dash-summary">Make your creator page feel like you.</p></div></div>
      <SettingsForm name={user.name} bio={user.bio ?? ""} goalTitle={user.goalTitle ?? ""} goalTarget={user.goalTarget} username={user.username} avatarUrl={user.avatarUrl} bannerUrl={user.bannerUrl} />
    </div>
  );
}
