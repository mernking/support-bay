import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold">Settings</h1>
      <form action="/api/settings" method="POST" className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium">Name</label>
          <input name="name" defaultValue={user?.name ?? ""} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Bio</label>
          <textarea name="bio" defaultValue={user?.bio ?? ""} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Goal Title</label>
          <input name="goalTitle" defaultValue={user?.goalTitle ?? ""} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Goal Target (cents)</label>
          <input name="goalTarget" type="number" defaultValue={user?.goalTarget ?? ""} className="w-full border rounded px-3 py-2" />
        </div>
        <button className="bg-pink-500 text-white px-6 py-2 rounded font-semibold">Save</button>
      </form>
    </main>
  );
}