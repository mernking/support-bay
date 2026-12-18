import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Session-based auth middleware (replaces clerkMiddleware).
// Protects /dashboard/* routes and redirects signed-in users away from /sign-in and /sign-up.
export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const token = request.cookies.get("sb_session")?.value;

  const isAuthRoute = request.nextUrl.pathname === "/sign-in" || request.nextUrl.pathname === "/sign-up";
  const isDashboard = request.nextUrl.pathname.startsWith("/dashboard");

  // If no session token, redirect unauthenticated users to sign-in.
  if (isDashboard && !token) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  // If signed in, redirect away from auth routes.
  if (isAuthRoute && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/sign-in",
    "/sign-up",
  ],
};
