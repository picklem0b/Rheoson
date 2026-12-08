"use client";

import { IconCloudOff, IconLogin } from "@tabler/icons-react";

import { useAuthState } from "@/hooks/useAuthState";
import { requestSignIn } from "@/lib/authGate";
import { ClerkAccount } from "./ClerkAccount";

/**
 * The account row inside the Profile card: for a guest it is the one place
 * that offers sign-in, and for a signed-in listener it becomes the account
 * summary and the way out. It sits above the folded sections so nobody has to
 * open "Privacy & security" to find it.
 */
export function AccountSection() {
  const { signedIn, configured } = useAuthState();

  if (signedIn) {
    return <ClerkAccount />;
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
        <IconCloudOff aria-hidden stroke={1.7} className="size-4" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium">Sync across devices</span>
        <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
          Play, search and queue without an account. Sign in to keep saved songs, playlists and
          settings on every device you listen from.
        </span>
      </span>

      <button
        type="button"
        onClick={requestSignIn}
        disabled={!configured}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50"
      >
        <IconLogin aria-hidden stroke={2} className="size-3.5" />
        {configured ? "Sign in" : "Not configured"}
      </button>

      {configured ? null : (
        <p className="w-full text-[11px] leading-relaxed text-muted-foreground">
          Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to enable accounts.
        </p>
      )}
    </div>
  );
}
