// Clerk reads the session on each request, but only once its keys exist;
// without them every request passes straight through and the game runs
// signed out, saving in the browser (docs/SERVER_SETUP.md).

import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const ready = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

export default ready ? clerkMiddleware() : () => NextResponse.next();

export const config = {
  // Clerk's recommended matcher: skip Next internals and static files (our sprites), always run for API routes.
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
