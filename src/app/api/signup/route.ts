import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(100),
  username: z.string().transform((value) => value.trim().toLowerCase()).pipe(
    z.string()
      .min(3, "Username must be at least 3 characters.")
      .max(50, "Username must be 50 characters or fewer.")
      .regex(/^[a-z0-9_-]+$/, "Username can use only letters, numbers, hyphens, and underscores."),
  ),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        { error: "Database is not configured. Add DATABASE_URL to .env.local and restart the dev server." },
        { status: 503 },
      );
    }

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
      username: data.username,
      passwordHash,
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message ?? "Please check your signup details." }, { status: 400 });
    }

    console.error("Signup failed while accessing the database:", err);
    return NextResponse.json(
      { error: "Could not reach the SupportBay database. Check DATABASE_URL and make sure the database schema has been applied." },
      { status: 503 },
    );
  }
}
