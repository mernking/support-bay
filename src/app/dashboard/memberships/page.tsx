import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { memberships } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function MembershipsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const all = await db.select().from(memberships).where(eq(memberships.creatorId, session.user.id)).orderBy(memberships.createdAt);

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Memberships</h1>

      <div className="border rounded-xl p-6 mb-8">
        <h3 className="font-semibold text-lg mb-4">Active memberships</h3>
        <ul className="space-y-3">
          {all.filter((m) => m.status === "active").map((m) => (
            <li key={m.id} className="border-b last:border-none py-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">{m.tier}</span>
                <span className="text-sm text-gray-500">since {new Date(m.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="text-sm mt-1">Amount: $${(m.amountCents / 100).toFixed(2)} / month</p>
              <p className="text-xs text-gray-400">Email: {m.supporterEmail}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="border rounded-xl p-6">
        <h3 className="font-semibold text-lg mb-4">All memberships</h3>
        <p className="text-sm text-gray-500">{all.length} total</p>
        <ul className="space-y-2 text-sm">
          {all.map((m) => (
            <li key={m.id} className="border-b last:border-none py-1">
              <span className={m.status === "active" ? "text-pink-600" : "text-gray-400"}>
                {m.status}
              </span>
              <span className="ml-2">— ${(m.amountCents / 100).toFixed(2)} / {m.tier}</span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}