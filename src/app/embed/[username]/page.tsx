import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function EmbedPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const [creator] = await db.select().from(users).where(eq(users.username, username));
  if (!creator) notFound();

  const progress = creator.goalTarget ? Math.min(100, Math.round(((creator.goalCurrent ?? 0) / creator.goalTarget) * 100)) : 0;

  return (
    <main className="support-embed-page">
      <article className="support-embed-card">
        <div className="support-embed-top"><span className="support-embed-mark"><Heart size={14} fill="currentColor" /></span><span>CREATOR SUPPORT</span></div>
        <div className="support-embed-person"><span className="support-embed-avatar">{creator.avatarUrl ? <img src={creator.avatarUrl} alt="" /> : creator.name.slice(0, 1).toUpperCase()}</span><div><h1>Support {creator.name}</h1><p>{creator.bio || "Help make more of what you love."}</p></div></div>
        {creator.goalTarget && <div className="support-embed-goal"><div><strong>{creator.goalTitle || "Creator goal"}</strong><span>{progress}%</span></div><i><b style={{ width: `${progress}%` }} /></i><small>${((creator.goalCurrent ?? 0) / 100).toFixed(2)} raised of ${(creator.goalTarget / 100).toFixed(2)}</small></div>}
        <Link href={`/u/${creator.username}`} target="_blank" rel="noreferrer" className="support-embed-button">Send a little support <ArrowRight size={14} /></Link>
        <p className="support-embed-foot">Secure support powered by <strong>Whop</strong></p>
      </article>
    </main>
  );
}
