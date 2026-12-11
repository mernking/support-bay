import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk's Frontend API proxy MUST be handled here: with a live publishable
// key on a *.vercel.app hostname the SDK auto-enables proxying and loads
// ClerkJS from https://<your-domain>/__clerk/... — if this matcher/middleware
// does not intercept it, Vercel serves the SPA HTML instead of JavaScript
// ("Refused to execute script ... MIME type (text/html) is not executable").
// frontendApiProxy: true makes that handling explicit on every hostname.
// Wrap so proxy failures are visible in Vercel function logs (the browser
// only shows a bare 401). clerkMiddleware handles /__clerk internally.
const clerkProxy = clerkMiddleware({
  frontendApiProxy: { enabled: true, path: "/__clerk" },
});

export default clerkProxy;

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params.
    // NOTE: /__clerk must NOT be skipped — clerkMiddleware proxies it to
    // Clerk's Frontend API, which is what serves clerk.browser.js.
    "/((?!_next|__clerk/.*$|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes and the Clerk proxy path itself.
    "/__clerk/(.*)",
    "/(api|trpc)(.*)",
  ],
};
