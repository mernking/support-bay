import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users, donations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export default async function DashboardHome() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  const recent = await db.select().from(donations)
    .where(eq(donations.creatorId, session.user.id))
    .orderBy(desc(donations.createdAt))
    .limit(20);

  const total = recent.reduce((s, d) => s + d.amountCents, 0);

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="border rounded p-4">
          <p className="text-gray-500 text-sm">Total Received</p>
          <p className="text-2xl font-bold">${(total / 100).toFixed(2)}</p>
        </div>
        <div className="border rounded p-4">
          <p className="text-gray-500 text-sm">Supporters</p>
          <p className="text-2xl font-bold">{recent.length}</p>
        </div>
        <div className="border rounded p-4">
          <p className="text-gray-500 text-sm">Your Page</p>
          <a href={`/u/${user?.username}`} className="text-pink-500 underline">View</a>
        </div>
      </div>

      <h2 className="text-xl font-semibold mt-8 mb-4">Recent Donations</h2>
      <ul className="space-y-2">
        {recent.map((d) => (
          <li key={d.id} className="border rounded p-3 flex justify-between">
            <div>
              <p className="font-medium">{d.isAnonymous ? "Anonymous" : d.supporterName ?? "Someone"}</p>
              <p className="text-sm text-gray-600">{d.message}</p>
            </div>
            <p className="font-semibold">${(d.amountCents / 100).toFixed(2)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}