import { NextRequest, NextResponse } from "next/server";
import { getCurrentCreator } from "@/lib/current-creator";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

const updateSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  body: z.string().trim().min(10).max(5000).optional(),
  goalTarget: z.number().int().positive().nullable().optional(),
  commentsEnabled: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, "Choose at least one project setting to update.");

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to update this project." }, { status: 401 });
  const { id } = await params;
  const projectId = z.string().uuid().safeParse(id);
  if (!projectId.success) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  try {
    const data = updateSchema.parse(await req.json());
    const [updated] = await db.update(projects).set({ ...data, updatedAt: new Date() })
      .where(and(eq(projects.id, id), eq(projects.creatorId, creator.profile.id)))
      .returning({ id: projects.id });
    if (!updated) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Check your changes." }, { status: 400 });
    console.error("Could not update project:", error);
    return NextResponse.json({ error: "Your changes could not be saved." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to remove this project." }, { status: 401 });
  const { id } = await params;
  const projectId = z.string().uuid().safeParse(id);
  if (!projectId.success) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const [deleted] = await db.delete(projects).where(and(eq(projects.id, id), eq(projects.creatorId, creator.profile.id))).returning({ id: projects.id });
  if (!deleted) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
