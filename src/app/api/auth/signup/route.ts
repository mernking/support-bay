import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser, setSessionCookie } from "@/lib/auth";

const signupSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  name: z.string().trim().min(1, "Name is required.").max(100),
  username: z.string().trim().min(3, "Username must be at least 3 characters.").max(50).regex(/^[a-zA-Z0-9_-]+$/, "Use only letters, numbers, underscores and hyphens."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = signupSchema.parse(body);

    const user = await createUser({
      email: data.email.toLowerCase().trim(),
      password: data.password,
      name: data.name,
      username: data.username.toLowerCase().trim(),
    });

    const response = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name, username: user.username } });
    setSessionCookie(response, user.id);
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Invalid signup details." }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Signup failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
