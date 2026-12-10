import { NextRequest, NextResponse } from "next/server";
import { getCurrentCreator } from "@/lib/current-creator";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { deleteStoredProfileImage, uploadProfileImage, type ProfileImageKind } from "@/lib/profile-image";
import { z } from "zod";

const kindSchema = z.enum(["avatar", "banner"]);

export async function POST(req: NextRequest) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to upload a profile image." }, { status: 401 });

  try {
    const form = await req.formData();
    const kind = kindSchema.parse(form.get("kind"));
    const file = form.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    }

    const [current] = await db.select({ avatarUrl: users.avatarUrl, bannerUrl: users.bannerUrl }).from(users).where(eq(users.id, creator.profile.id));
    const publicUrl = await uploadProfileImage({ userId: creator.profile.id, kind: kind as ProfileImageKind, file });

    const patch = kind === "avatar" ? { avatarUrl: publicUrl } : { bannerUrl: publicUrl };
    await db.update(users).set({ ...patch, updatedAt: new Date() }).where(eq(users.id, creator.profile.id));

    const previousUrl = kind === "avatar" ? current?.avatarUrl : current?.bannerUrl;
    if (previousUrl && previousUrl !== publicUrl) {
      await deleteStoredProfileImage(previousUrl).catch(() => undefined);
    }

    return NextResponse.json({ ok: true, url: publicUrl, kind });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Choose whether this is a profile picture or a banner." }, { status: 400 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed. Please try again." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const creator = await getCurrentCreator();
  if (!creator) return NextResponse.json({ error: "Sign in to remove a profile image." }, { status: 401 });

  try {
    const kind = kindSchema.parse(req.nextUrl.searchParams.get("kind"));
    const [current] = await db.select({ avatarUrl: users.avatarUrl, bannerUrl: users.bannerUrl }).from(users).where(eq(users.id, creator.profile.id));
    const patch = kind === "avatar" ? { avatarUrl: null } : { bannerUrl: null };
    await db.update(users).set({ ...patch, updatedAt: new Date() }).where(eq(users.id, creator.profile.id));

    const previousUrl = kind === "avatar" ? current?.avatarUrl : current?.bannerUrl;
    await deleteStoredProfileImage(previousUrl).catch(() => undefined);
    return NextResponse.json({ ok: true, kind });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Unknown image type." }, { status: 400 });
    return NextResponse.json({ error: "Could not remove that image." }, { status: 500 });
  }
}
