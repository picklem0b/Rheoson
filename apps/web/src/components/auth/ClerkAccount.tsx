"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { IconCloudCheck, IconLogout } from "@tabler/icons-react";

/** Shown only from inside <ClerkProvider>: the signed-in identity and sign out. */
export function ClerkAccount() {
  const { isLoaded, user } = useUser();
  const clerk = useClerk();
  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const name = user?.fullName ?? user?.username ?? null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
        <IconCloudCheck aria-hidden stroke={1.7} className="size-4" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">
          {isLoaded ? (email ?? name ?? "Signed in") : "Loading account…"}
        </span>
        <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
          Library, follows and settings sync to this account. Signing out clears them from this
          browser; they stay on the account.
        </span>
      </span>

      <button
        type="button"
        onClick={() => void clerk.signOut({ redirectUrl: "/profile" })}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <IconLogout aria-hidden stroke={1.8} className="size-3.5" />
        Sign out
      </button>
    </div>
  );
}
