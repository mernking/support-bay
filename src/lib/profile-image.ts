import "server-only";
import { getSupabaseServerClient, PROFILE_IMAGES_BUCKET } from "@/lib/supabase-server";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export type ProfileImageKind = "avatar" | "banner";
export type ProjectImageKind = "project-banner";

export function validateProfileImage(file: File) {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Choose a JPG, PNG, WebP, or GIF image.");
  }
  if (file.size <= 0) throw new Error("That image file is empty.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image must be 8 MB or smaller.");
}

export async function uploadProfileImage({
  userId,
  kind,
  file,
}: {
  userId: string;
  kind: ProfileImageKind;
  file: File;
}): Promise<string> {
  validateProfileImage(file);

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error(
      "Supabase Storage is not configured. Add SUPABASE_URL and SUPABASE_SECRETE (or SUPABASE_SECRET_KEY) to .env.local.",
    );
  }

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/gif" ? "gif" : "jpg";
  const path = `${userId}/${kind}-${Date.now()}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from(PROFILE_IMAGES_BUCKET).upload(path, bytes, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });

  if (error) {
    throw new Error(
      `Supabase Storage upload failed (${error.message}). Create the public "${PROFILE_IMAGES_BUCKET}" bucket in Supabase Dashboard → Storage.`,
    );
  }

  const { data } = supabase.storage.from(PROFILE_IMAGES_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("Supabase did not return a public image URL.");
  return data.publicUrl;
}

export async function deleteStoredProfileImage(publicUrl: string | null | undefined) {
  if (!publicUrl) return;
  const supabase = getSupabaseServerClient();
  if (!supabase) return;

  const marker = `/storage/v1/object/public/${PROFILE_IMAGES_BUCKET}/`;
  const index = publicUrl.indexOf(marker);
  if (index < 0) return;
  const path = decodeURIComponent(publicUrl.slice(index + marker.length).split("?")[0]);
  if (path) await supabase.storage.from(PROFILE_IMAGES_BUCKET).remove([path]);
}

export async function uploadProjectBanner({ userId, projectId, file }: { userId: string; projectId: string; file: File }): Promise<string> {
  validateProfileImage(file);
  const supabase = getSupabaseServerClient();
  if (!supabase) throw new Error("Supabase Storage is not configured. Add SUPABASE_URL and SUPABASE_SECRETE to .env.local.");
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/projects/${projectId}-${Date.now()}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage.from(PROFILE_IMAGES_BUCKET).upload(path, bytes, { contentType: file.type, cacheControl: "3600", upsert: false });
  if (error) throw new Error(`Supabase Storage upload failed (${error.message}).`);
  const { data } = supabase.storage.from(PROFILE_IMAGES_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) throw new Error("Supabase did not return a public image URL.");
  return data.publicUrl;
}
