import { clerkMiddleware } from "@clerk/nextjs/server";
import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";

/**
 * Clerk only runs where it is configured. A clone with no keys keeps building
 * and serving: guests get the whole catalogue, the sync routes answer 401.
 */
const configured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

const withClerk = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!configured) {
    return NextResponse.next();
  }

  return withClerk(request, event);
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
