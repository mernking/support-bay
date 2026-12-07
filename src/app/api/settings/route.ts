import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
  goalTitle: z.string().max(100).optional(),
  goalTarget: z.coerce.number().int().positive().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = schema.parse(body);

  await db.update(users).set({
    name: data.name,
    bio: data.bio,
    goalTitle: data.goalTitle,
    goalTarget: data.goalTarget,
  }).where(eq(users.id, session.user.id));

  return NextResponse.json({ ok: true });
}
