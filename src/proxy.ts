// Clerk reads the session on each request, but only once its keys exist;
// without them every request passes straight through and the game runs
// signed out, saving in the browser (docs/SERVER_SETUP.md).

import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const ready = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

export default ready ? clerkMiddleware() : () => NextResponse.next();

export const config = {
  // Only the API asks who the player is. On the page itself Clerk would send every
  // first visit through its own site and back, so the game could not open without it.
  matcher: ["/api/:path*"],
};
