"use client";

import { useAuthState } from "@/hooks/useAuthState";
import { requestSignIn } from "@/lib/authGate";
import { ClerkAccount } from "./ClerkAccount";

/** The Profile tab's account block, for guests and signed-in listeners alike. */
export function AccountSection() {
  const { signedIn, configured } = useAuthState();

  if (signedIn) {
    return <ClerkAccount />;
  }

  return (
    <div className="space-y-2">
      <p>
        Rheoson works without an account: play, search and build a queue as a guest. Sign in when
        you want saved songs, playlists, follows and settings on every device.
      </p>
      <button
        type="button"
        onClick={requestSignIn}
        disabled={!configured}
        className="rounded-lg border border-border/60 px-2.5 py-1 text-[11px] font-medium text-foreground outline-none transition-colors hover:bg-secondary disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        {configured ? "Sign in or create an account" : "Sign-in not configured"}
      </button>
      {configured ? null : (
        <p className="text-[11px]">
          Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to enable accounts.
        </p>
      )}
    </div>
  );
}
