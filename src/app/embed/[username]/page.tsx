import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function EmbedPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const [creator] = await db.select().from(users).where(eq(users.username, username));
  if (!creator) notFound();

  return (
    <main className="p-4">
      <div className="border rounded-lg p-4 max-w-sm">
        <h2 className="font-semibold">Support {creator.name}</h2>
        <p className="text-sm text-gray-600 mt-1">{creator.bio}</p>
        <a href={`${process.env.NEXT_PUBLIC_APP_URL}/u/${creator.username}`} target="_blank" className="mt-3 block text-center bg-pink-500 text-white py-2 rounded text-sm font-semibold">
          Support
        </a>
      </div>
    </main>
  );
}