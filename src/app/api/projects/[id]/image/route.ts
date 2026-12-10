import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { deleteStoredProfileImage, uploadProjectBanner } from "@/lib/profile-image";
import { z } from "zod";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to add a project image." }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  try {
    const form = await req.formData();
    const file = form.get("image");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });

    const [project] = await db.select({ id: projects.id, imageUrl: projects.imageUrl, creatorId: projects.creatorId }).from(projects).where(eq(projects.id, id));
    if (!project || project.creatorId !== session.user.id) return NextResponse.json({ error: "Project not found." }, { status: 404 });

    const url = await uploadProjectBanner({ userId: session.user.id, projectId: id, file });
    await db.update(projects).set({ imageUrl: url, updatedAt: new Date() }).where(and(eq(projects.id, id), eq(projects.creatorId, session.user.id)));
    if (project.imageUrl && project.imageUrl !== url) await deleteStoredProfileImage(project.imageUrl).catch(() => undefined);
    return NextResponse.json({ ok: true, url });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to remove the project image." }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const [project] = await db.select({ imageUrl: projects.imageUrl, creatorId: projects.creatorId }).from(projects).where(eq(projects.id, id));
  if (!project || project.creatorId !== session.user.id) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  await db.update(projects).set({ imageUrl: null, updatedAt: new Date() }).where(and(eq(projects.id, id), eq(projects.creatorId, session.user.id)));
  await deleteStoredProfileImage(project.imageUrl).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
