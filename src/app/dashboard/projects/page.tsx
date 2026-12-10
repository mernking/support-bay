import { getCurrentCreator } from "@/lib/current-creator";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ProjectManager, type ManagedProject } from "@/components/dashboard/project-manager";

export default async function ProjectsPage() {
  const creator = await getCurrentCreator();
  if (!creator) redirect("/sign-in");
  const creatorProjects = await db.select().from(projects).where(eq(projects.creatorId, creator.profile.id)).orderBy(desc(projects.createdAt));
  const initialProjects: ManagedProject[] = creatorProjects.map((project) => ({ ...project, goalCurrent: project.goalCurrent ?? 0, createdAt: project.createdAt.toISOString() }));

  return (
    <div className="dash-page">
      <div className="dash-heading"><div><p className="dash-overline">Bring people into the process</p><h1 className="dash-title">Projects</h1><p className="dash-summary">Post what you’re making and give supporters a way to be part of it.</p></div></div>
      <ProjectManager initialProjects={initialProjects} />
    </div>
  );
}
