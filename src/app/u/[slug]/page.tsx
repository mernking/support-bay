import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Heart, MessageCircle, Sparkles } from "lucide-react";
import { db } from "@/db";
import { users, donations, projects } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { SupportForm } from "@/components/profile/support-form";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function ProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [creator] = await db.select().from(users).where(eq(users.username, slug));
  if (!creator) notFound();

  const [allRecent, creatorProjects] = await Promise.all([
    db.select().from(donations).where(eq(donations.creatorId, creator.id)).orderBy(desc(donations.createdAt)).limit(20),
    db.select().from(projects).where(eq(projects.creatorId, creator.id)).orderBy(desc(projects.createdAt)),
  ]);
  const paidDonations = allRecent.filter((donation) => donation.status === "completed" || donation.status === "partially_refunded");
  const recent = paidDonations.slice(0, 8);
  const supporters = new Set(paidDonations.map((donation) => donation.supporterEmail).filter(Boolean)).size;
  const goalCurrent = creator.goalCurrent ?? 0;
  const progress = creator.goalTarget ? Math.min(100, Math.round((goalCurrent / creator.goalTarget) * 100)) : 0;

  return (
    <main className="creator-public-page">
      <header className="creator-public-header">
        <Link href="/" className="brand"><span className="brand-mark"><Heart size={15} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link>
        <span>For the work you love making</span>
      </header>
      <div className="creator-public-wrap">
        <Link href="/" className="creator-back-link"><ArrowLeft size={14} /> Back to SupportBay</Link>
        <section className="creator-hero-card">
          <div className="creator-public-cover">{creator.bannerUrl ? <img className="creator-public-banner" src={creator.bannerUrl} alt="" /> : <><span className="creator-cover-sun" /><span className="creator-cover-hill creator-cover-hill-back" /><span className="creator-cover-hill creator-cover-hill-front" /><span className="creator-cover-label">A CREATOR, SUPPORTED</span></>}</div>
          <div className="creator-public-details">
            <div className="creator-public-avatar">{creator.avatarUrl ? <img src={creator.avatarUrl} alt="" /> : creator.name.slice(0, 1).toUpperCase()}</div>
            <div className="creator-public-heading"><div><h1>{creator.name}</h1><p>@{creator.username}</p></div><span className="creator-public-badge"><Sparkles size={13} /> Creator</span></div>
            <p className="creator-public-bio">{creator.bio || "Making things with care, and glad to have you here."}</p>
            <div className="creator-public-meta"><span><Heart size={14} /> {supporters} {supporters === 1 ? "supporter" : "supporters"}</span><span><i /> Here for the making</span></div>
          </div>
        </section>

        <div className="creator-public-grid">
          <div className="creator-public-main">
            {creator.goalTarget ? <section className="creator-goal-card"><div className="creator-section-heading"><div><span className="creator-section-kicker">THE NEXT BIG THING</span><h2>{creator.goalTitle || "Help make the next idea happen"}</h2></div><span className="creator-goal-percent">{progress}%</span></div><div className="creator-goal-track"><span style={{ width: `${progress}%` }} /></div><div className="creator-goal-numbers"><strong>{money(goalCurrent)} raised</strong><span>of {money(creator.goalTarget)}</span></div></section> : <section className="creator-note-card"><Sparkles size={17} /><p>Every bit of encouragement helps {creator.name.split(" ")[0]} keep creating.</p></section>}

            {creatorProjects.length > 0 && <section className="creator-projects-card"><div className="creator-section-heading"><div><span className="creator-section-kicker">WORK IN PROGRESS</span><h2>Projects to be part of</h2></div><span className="creator-supporter-count">{creatorProjects.length} shared</span></div><div className="creator-projects-list">{creatorProjects.map((project) => {
                const projectProgress = project.goalTarget ? Math.min(100, Math.round(((project.goalCurrent ?? 0) / project.goalTarget) * 100)) : 0;
                return <Link href={`/projects/${project.id}`} className="creator-project-post" key={project.id}>
                  <span className="creator-project-post-cover">{project.imageUrl ? <img src={project.imageUrl} alt="" /> : <><span className="creator-cover-sun" /><span className="creator-cover-hill creator-cover-hill-back" /><span className="creator-cover-hill creator-cover-hill-front" /></>}</span>
                  <span className="creator-project-post-body">
                    <strong>{project.title}</strong>
                    <small>{project.body}</small>
                    {project.goalTarget ? <><span className="creator-project-post-goal"><em>${((project.goalCurrent ?? 0) / 100).toFixed(2)} raised of ${(project.goalTarget / 100).toFixed(2)}</em><span className="creator-project-post-track"><span style={{ width: `${projectProgress}%` }} /></span></span></> : null}
                    <span className="creator-project-post-meta">{new Date(project.createdAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}{project.commentsEnabled ? <><span aria-hidden="true"> · </span><MessageCircle size={11} /> Comments open</> : null}<span className="creator-project-post-open">View project <ArrowUpRight size={12} /></span></span>
                  </span>
                </Link>;
              })}</div></section>}

            <section className="creator-recent-card"><div className="creator-section-heading"><div><span className="creator-section-kicker">KIND WORDS, KIND PEOPLE</span><h2>Recent supporters</h2></div><span className="creator-supporter-count">{supporters} total</span></div>
              {recent.length ? <ul className="creator-supporter-list">{recent.map((donation) => {
                const name = donation.isAnonymous ? "A kind human" : donation.supporterName || "A supporter";
                return <li key={donation.id}><span className="creator-supporter-avatar">{donation.isAnonymous ? <Heart size={14} fill="currentColor" /> : name.slice(0, 1).toUpperCase()}</span><span className="creator-supporter-copy"><strong>{name}</strong><small>{donation.message || "Sent a little love"}</small></span><span className="creator-supporter-amount">{money(Math.max(0, donation.amountCents - (donation.refundedCents ?? 0)))}</span></li>;
              })}</ul> : <p className="creator-empty-support">Be the first to leave a little encouragement.</p>}
            </section>
          </div>

          <aside className="creator-support-card"><div className="creator-support-card-head"><span className="creator-support-icon"><Heart size={16} fill="currentColor" /></span><div><h2>Support {creator.name.split(" ")[0]}</h2><p>Back the work you want to see more of.</p></div></div><SupportForm creatorId={creator.id} creatorName={creator.name} /><Link href={`/embed/${creator.username}`} className="creator-embed-link">Embed this support card <ArrowUpRight size={13} /></Link></aside>
        </div>
      </div>
      <footer className="creator-public-footer"><Link href="/" className="brand"><span className="brand-mark"><Heart size={13} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link><span>A little love goes a long way.</span><span>Powered by Whop</span></footer>
    </main>
  );
}
