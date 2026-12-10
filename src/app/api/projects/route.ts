import { NextRequest, NextResponse } from "next/server";
import { getCurrentCreator } from "@/lib/current-creator";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { z } from "zod";

const projectSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(5000),
  goalTarget: z.number().int().positive().nullable().optional(),
  commentsEnabled: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to publish a project." }, { status: 401 });

  try {
    const data = projectSchema.parse(await req.json());
    const [project] = await db.insert(projects).values({ creatorId: creator.profile.id, ...data }).returning({ id: projects.id });
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? "Check your project details." }, { status: 400 });
    console.error("Could not create project:", error);
    return NextResponse.json({ error: "Your project could not be published. Please try again." }, { status: 500 });
  }
}
