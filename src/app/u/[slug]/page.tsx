import { db } from "@/db";
import { users, donations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function ProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [creator] = await db.select().from(users).where(eq(users.username, slug));
  if (!creator) notFound();

  const recent = await db.select().from(donations)
    .where(eq(donations.creatorId, creator.id))
    .orderBy(desc(donations.createdAt))
    .limit(10);

  const progress = creator.goalTarget
    ? Math.min(100, Math.round(((creator.goalCurrent ?? 0) / creator.goalTarget) * 100))
    : 0;

  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center">
        {creator.avatarUrl && <img src={creator.avatarUrl} alt={creator.name} className="w-24 h-24 rounded-full mx-auto" />}
        <h1 className="text-3xl font-bold mt-4">{creator.name}</h1>
        <p className="text-gray-600 mt-2">{creator.bio}</p>
      </div>

      {creator.goalTarget && (
        <div className="mt-8">
          <p className="font-medium">{creator.goalTitle}</p>
          <div className="w-full bg-gray-200 rounded-full h-3 mt-2">
            <div className="bg-pink-500 h-3 rounded-full" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            ${((creator.goalCurrent ?? 0) / 100).toFixed(2)} of ${(creator.goalTarget / 100).toFixed(2)}
          </p>
        </div>
      )}

      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-4">Support {creator.name}</h2>
        <form id="donate-form" className="space-y-3">
          <input type="number" name="amount" min="1" step="0.01" placeholder="Amount (USD)" className="w-full border rounded px-3 py-2" required />
          <textarea name="message" placeholder="Leave a message (optional)" className="w-full border rounded px-3 py-2" maxLength={500} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="anonymous" /> Stay anonymous
          </label>
          <button type="submit" className="w-full bg-pink-500 text-white py-3 rounded font-semibold">
            Support
          </button>
        </form>
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-4">Recent Supporters</h2>
        <ul className="space-y-3">
          {recent.map((d) => (
            <li key={d.id} className="border rounded p-3">
              <p className="font-medium">{d.isAnonymous ? "Anonymous" : d.supporterName ?? "Someone"}</p>
              <p className="text-sm text-gray-600">{d.message}</p>
              <p className="text-xs text-gray-400">{new Date(d.createdAt).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}