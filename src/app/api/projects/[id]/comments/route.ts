import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { projectComments, projects } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const commentSchema = z.object({
  authorName: z.string().trim().min(1).max(80),
  content: z.string().trim().min(2).max(1000),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  try {
    const data = commentSchema.parse(await req.json());
    const [project] = await db.select({ id: projects.id, commentsEnabled: projects.commentsEnabled }).from(projects).where(eq(projects.id, id));
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    if (!project.commentsEnabled) return NextResponse.json({ error: "Comments are turned off for this project." }, { status: 403 });

    const [comment] = await db.insert(projectComments).values({ projectId: id, ...data }).returning({ id: projectComments.id });
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Check your comment." }, { status: 400 });
    console.error("Could not add project comment:", error);
    return NextResponse.json({ error: "Your comment could not be posted." }, { status: 500 });
  }
}
