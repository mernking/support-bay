import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk's Frontend API proxy: loads clerk.browser.js from /__clerk on every
// hostname so Vercel doesn't serve SPA HTML instead of JavaScript
// ("Refused to execute script ... MIME type (text/html) is not executable").
const clerkProxy = clerkMiddleware({
  frontendApiProxy: { enabled: true, path: "/__clerk" },
});

export default clerkProxy;

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params.
    // /__clerk must NOT be skipped — clerkMiddleware proxies it to Clerk's
    // Frontend API, which serves clerk.browser.js.
    "/((?!_next|__clerk/.*$|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes and the Clerk proxy path itself.
    "/__clerk/(.*)",
    "/(api|trpc)(.*)",
  ],
};
