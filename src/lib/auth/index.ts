import "server-only";

import crypto from "crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const AUTH_SECRET = process.env.AUTH_SECRET;
if (!AUTH_SECRET) {
  throw new Error("AUTH_SECRET environment variable is required");
}

const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days
const SESSION_COOKIE = "sb_session";

/** Hash a password using scrypt (built-in Node crypto). */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

/** Verify a password against a stored hash. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  return derived.toString("hex") === hash;
}

/** Sign a payload into a JWT-style token using HMAC-SHA256. */
export function signToken(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", AUTH_SECRET as string)
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${signature}`;
}

/** Verify and decode a JWT-style token. Returns null if invalid/expired. */
export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    const [headerB64, bodyB64, sigB64] = token.split(".");
    if (!headerB64 || !bodyB64 || !sigB64) return null;

    const expected = crypto
      .createHmac("sha256", AUTH_SECRET as string)
      .update(`${headerB64}.${bodyB64}`)
      .digest("base64url");
    if (expected !== sigB64) return null;

    const payload = JSON.parse(Buffer.from(bodyB64, "base64url").toString("utf8"));
    if (payload.exp && Date.now() > payload.exp * 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Get the current session userId from the cookie. */
export async function getSessionUserId(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const payload = verifyToken(token);
    if (!payload) return null;
    return String(payload.userId);
  } catch {
    return null;
  }
}

/** Set the session cookie on the response (called in Route handlers). */
export function setSessionCookie(response: Response, userId: string): Response {
  const token = signToken({ userId, exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE });
  response.headers.set(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${SESSION_MAX_AGE}; SameSite=Lax`,
  );
  return response;
}

/** Clear the session cookie. */
export function clearSessionCookie(response: Response): Response {
  response.headers.set(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`,
  );
  return response;
}

/** User record type. */
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
};

/** Look up a user by id. */
export async function getUserById(userId: string): Promise<AuthUser | null> {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      username: users.username,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
    })
    .from(users)
    .where(eq(users.id, userId));
  return user ?? null;
}

/** Look up a user by email. */
export async function getUserByEmail(email: string): Promise<AuthUser | null> {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      username: users.username,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
    })
    .from(users)
    .where(eq(users.email, email));
  return user ?? null;
}

/** Authenticate email + password, return user or null. */
export async function authenticateUser(email: string, password: string): Promise<AuthUser | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  // Need full passwordHash; fetch it separately.
  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!row?.passwordHash) return null;
  const ok = await verifyPassword(password, row.passwordHash);
  return ok ? user : null;
}

/** Create a new user with a hashed password. */
export async function createUser(data: {
  email: string;
  password: string;
  name: string;
  username: string;
}): Promise<AuthUser> {
  const existing = await getUserByEmail(data.email);
  if (existing) throw new Error("Email already registered");

  const [existingUsername] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, data.username));
  if (existingUsername) throw new Error("Username already taken");

  const passwordHash = await hashPassword(data.password);
  const [created] = await db
    .insert(users)
    .values({
      email: data.email,
      passwordHash,
      name: data.name,
      username: data.username,
      clerkId: null,
    })
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      username: users.username,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
    });
  if (!created) throw new Error("Could not create user");
  return created;
}

/** Get the current authenticated user (Server Components / API routes). */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  return getUserById(userId);
}
