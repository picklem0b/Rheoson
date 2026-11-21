"use client";

import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

import { AuthShell } from "@/components/auth/AuthShell";

const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/**
 * Email + six-digit code, Google, GitHub and Apple are all rendered by Clerk
 * from the instance's own settings; this page only hosts it. A guest can leave
 * at any point: the whole catalogue stays open without an account.
 */
export default function LoginPage() {
  return (
    <AuthShell mode="in">
      {configured ? (
        <SignIn routing="hash" signUpUrl="/join" />
      ) : (
        <div className="flex flex-col gap-2">
          <p className="border border-dashed border-foreground/30 px-3 py-3 text-center text-[11px] leading-relaxed text-muted-foreground">
            This deployment has no Clerk keys yet, so the form cannot open. Add{" "}
            <code className="text-foreground">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
            <code className="text-foreground">CLERK_SECRET_KEY</code> to switch accounts on.
          </p>
          <Link
            href="/"
            className="rounded-[2px] bg-primary px-3 py-2 text-center text-[11px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Listen as a guest
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
