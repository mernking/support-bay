import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(100),
  username: z.string().min(3).max(50).regex(/^[a-z0-9_-]+$/i),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    const [existing] = await db.select().from(users).where(eq(users.email, data.email));
    if (existing) return NextResponse.json({ error: "Email already in use" }, { status: 409 });

    const [existingUsername] = await db.select().from(users).where(eq(users.username, data.username));
    if (existingUsername) return NextResponse.json({ error: "Username taken" }, { status: 409 });

    const passwordHash = await bcrypt.hash(data.password, 12);
    await db.insert(users).values({
      email: data.email,
      name: data.name,
      username: data.username.toLowerCase(),
      passwordHash,
    });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Signup failed" }, { status: 400 });
  }
}