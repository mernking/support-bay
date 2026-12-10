import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PROFILE_IMAGES_BUCKET = process.env.SUPABASE_PROFILE_BUCKET?.trim() || "creator-images";

function firstEnv(...names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return undefined;
}

/**
 * Server-only Supabase client.
 *
 * Prefer the service/secret key server-side. This app currently stores it as
 * SUPABASE_SECRETE; standard SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY
 * names are supported too. Never import this module from a client component.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const url = firstEnv("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const key = firstEnv(
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_SECRETE",
    "SUPABASE_SECRET",
  );

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function supabaseStorageConfigured() {
  return Boolean(getSupabaseServerClient());
}
