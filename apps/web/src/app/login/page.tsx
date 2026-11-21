"use client";

import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/**
 * Email + six-digit code, Google, GitHub and Apple are all rendered by Clerk
 * from the instance's own settings; this page only hosts it. A guest can leave
 * at any point: the whole catalogue stays open without an account.
 */
export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 py-6">
      <span className="grid size-14 place-items-center overflow-hidden rounded-2xl bg-card ring-1 ring-border/60">
        {/* biome-ignore lint/performance/noImgElement: a static brand asset, no optimisation needed */}
        <img src="/assets/logo.png" alt="" className="size-full object-cover" />
      </span>

      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold tracking-tight">Sign in to Rheoson</h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Use an email code, or continue with Google, GitHub or Apple. Your saves, playlists,
          follows and settings then follow you to every device.
        </p>
      </div>

      {configured ? (
        <SignIn routing="hash" signUpUrl="/join" />
      ) : (
        <p className="rounded-xl border border-dashed border-border/60 px-3 py-3 text-center text-xs leading-relaxed text-muted-foreground">
          This deployment has no Clerk keys yet. Add{" "}
          <code className="text-foreground">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
          <code className="text-foreground">CLERK_SECRET_KEY</code> to enable sign-in.
        </p>
      )}

      <Link
        href="/"
        className="text-[11px] font-medium text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        Continue as a guest
      </Link>
    </div>
  );
}
