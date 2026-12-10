import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Heart, MessageCircle, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { donations, projectComments, projects, users } from "@/db/schema";
import { ProjectComments, type PublicProjectComment } from "@/components/profile/project-comments";
import { SupportForm } from "@/components/profile/support-form";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project] = await db.select().from(projects).where(eq(projects.id, id));
  if (!project) notFound();

  const [[creator], commentRows, supportRows] = await Promise.all([
    db.select().from(users).where(eq(users.id, project.creatorId)),
    project.commentsEnabled ? db.select().from(projectComments).where(eq(projectComments.projectId, project.id)).orderBy(desc(projectComments.createdAt)).limit(50) : Promise.resolve([]),
    db.select({ amountCents: donations.amountCents }).from(donations).where(eq(donations.projectId, project.id)),
  ]);
  if (!creator) notFound();

  const supports = supportRows;
  const raised = project.goalCurrent ?? supports.reduce((sum, donation) => sum + donation.amountCents, 0);
  const progress = project.goalTarget ? Math.min(100, Math.round((raised / project.goalTarget) * 100)) : 0;
  const initialComments: PublicProjectComment[] = commentRows.map((comment) => ({ ...comment, createdAt: comment.createdAt.toISOString() }));

  return (
    <main className="project-public-page">
      <header className="project-public-header"><Link href="/" className="brand"><span className="brand-mark"><Heart size={14} fill="currentColor" /></span>supportbay<span className="brand-period">.</span><span className="project-brand-divider">/</span><span className="project-brand-label">PROJECTS</span></Link><Link href={`/u/${creator.username}`} className="project-creator-link">More from {creator.name.split(" ")[0]} <ArrowUpRight size={13} /></Link></header>
      <div className="project-public-wrap">
        <Link href={`/u/${creator.username}`} className="project-back-link"><ArrowLeft size={13} /> {creator.name}’s creator page</Link>
        <div className="project-public-grid">
          <div className="project-public-main">
            <article className="project-story-card">
              <div className="project-story-cover">{project.imageUrl ? <img className="project-story-image" src={project.imageUrl} alt="" /> : <><span className="project-cover-sun" /><span className="project-cover-orbit" /><span className="project-cover-hill project-cover-hill-back" /><span className="project-cover-hill project-cover-hill-front" /></>}<span className="project-cover-stamp"><Sparkles size={13} /> A PROJECT BY {creator.name.toUpperCase()}</span></div>
              <div className="project-story-content"><p className="project-published-date">SHARED {new Date(project.createdAt).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}</p><h1>{project.title}</h1><p className="project-story-author">A project by <Link href={`/u/${creator.username}`}>{creator.name}</Link></p><div className="project-story-body">{project.body}</div>
                <div className="project-story-footer"><span><Heart size={13} /> {supports.length} {supports.length === 1 ? "supporter" : "supporters"}</span>{project.commentsEnabled && <a href="#comments"><MessageCircle size={13} /> {commentRows.length} comments</a>}</div>
              </div>
            </article>
            {project.commentsEnabled ? <ProjectComments projectId={project.id} initialComments={initialComments} /> : <section className="project-comments-closed"><MessageCircle size={17} /><div><strong>Comments are turned off</strong><p>The creator has closed the conversation on this project.</p></div></section>}
          </div>
          <aside className="project-support-column">
            <section className="project-progress-panel"><p className="project-detail-kicker">BACK THIS PROJECT</p><h2>Help bring it to life.</h2><p>Every contribution moves {creator.name.split(" ")[0]} a little closer to the finish line.</p>
              {project.goalTarget ? <><div className="project-funding-numbers"><strong>${(raised / 100).toFixed(2)}</strong><span>of ${(project.goalTarget / 100).toFixed(2)}</span></div><div className="project-funding-track"><span style={{ width: `${progress}%` }} /></div><small className="project-funding-caption">{progress}% of the goal reached</small></> : <div className="project-support-count"><Heart size={14} /> {supports.length} people have backed this project</div>}
            </section>
            <section className="creator-support-card project-support-card"><div className="creator-support-card-head"><span className="creator-support-icon"><Heart size={15} fill="currentColor" /></span><div><h2>Support this project</h2><p>Your support goes straight toward the work.</p></div></div><SupportForm creatorId={creator.id} creatorName={creator.name} projectId={project.id} allowMembership={false} /></section>
            <Link href={`/u/${creator.username}`} className="project-creator-card"><span className="project-creator-avatar">{creator.avatarUrl ? <img src={creator.avatarUrl} alt="" /> : creator.name.slice(0, 1).toUpperCase()}</span><span><small>MADE BY</small><strong>{creator.name}</strong><em>Visit creator page <ArrowUpRight size={11} /></em></span></Link>
          </aside>
        </div>
      </div>
      <footer className="creator-public-footer"><Link href="/" className="brand"><span className="brand-mark"><Heart size={13} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link><span>For the work you love.</span><span>Powered by Whop</span></footer>
    </main>
  );
}
