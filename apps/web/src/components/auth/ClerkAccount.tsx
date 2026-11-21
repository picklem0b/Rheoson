"use client";

import { useClerk, useUser } from "@clerk/nextjs";

/** Shown only from inside <ClerkProvider>: the signed-in identity and sign out. */
export function ClerkAccount() {
  const { isLoaded, user } = useUser();
  const clerk = useClerk();
  const email = user?.primaryEmailAddress?.emailAddress ?? null;

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-border/50 bg-card/50 px-2.5 py-2">
        <p className="text-[12px] font-medium text-foreground">
          {isLoaded ? (user?.fullName ?? user?.username ?? "Signed in") : "Loading account…"}
        </p>
        {email ? <p className="text-[11px] text-muted-foreground">{email}</p> : null}
      </div>
      <p>
        Your library, follows and app settings sync to this account. Signing out clears the saved
        songs, playlists and follows from this browser; they stay on the account.
      </p>
      <button
        type="button"
        onClick={() => void clerk.signOut({ redirectUrl: "/profile" })}
        className="rounded-lg border border-border/60 px-2.5 py-1 text-[11px] font-medium text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        Sign out
      </button>
    </div>
  );
}
