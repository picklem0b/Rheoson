"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePreferences } from "@/hooks/usePreferences";
import { useProfile } from "@/hooks/useProfile";
import { isActivePath, primaryNav } from "@/lib/navItems";
import { defaultProfile, profileAccentGradient, profileInitials } from "@/lib/profile";

type BottomNavProps = {
  placement: "top" | "bottom";
  /** The docked player rides in the same panel, above the tabs. */
  children?: React.ReactNode;
};

const spring = "duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]";

export function BottomNav({ placement, children }: BottomNavProps) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const profile = useProfile();
  /* Clerk is not installed yet, so a profile with a real name stands in for a
     signed-in account. When the session lands, read this from the user there. */
  const signedIn =
    profile.displayName !== defaultProfile.displayName || profile.handle !== defaultProfile.handle;
  const style = preferences.navStyle;
  /* Minimal drops the words as well as the shadow; every other style follows
     the label setting. */
  const labelled = style !== "minimal" && preferences.navLabelMode === "always";

  return (
    <nav
      aria-label="Primary"
      className={
        placement === "top"
          ? "z-30 flex justify-center px-4 pt-3 pb-1"
          : "fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      }
    >
      <div
        className={`relative mx-auto flex w-full flex-col overflow-hidden ${
          placement === "top"
            ? "max-w-md rounded-[10px] border border-foreground/20 bg-background shadow-[var(--shadow-sheet)]"
            : `max-w-sm rounded-[14px] border border-foreground/20 bg-card/95 backdrop-blur-xl ${
                style === "flat" ? "" : "shadow-[var(--shadow-lift)]"
              }`
        }`}
      >
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 top-0 h-px ${
            placement === "top" ? "bg-foreground/15" : "bg-foreground/[0.07]"
          }`}
        />

        {/* The player sits on top; navigation stays pinned to the bottom edge. */}
        {children}

        <ul className="relative flex items-stretch">
          {primaryNav.map((item) => {
            const active = isActivePath(pathname, item.href);
            const showLabel = labelled || active;

            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={showLabel ? undefined : item.label}
                  title={showLabel ? undefined : item.label}
                  className={`group relative flex min-h-12 flex-col items-center justify-center outline-none transition-colors ${spring} focus-visible:ring-2 focus-visible:ring-ring/50 ${
                    showLabel ? "gap-1 pt-2.5 pb-2" : "py-3"
                  } ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {/* The active tab is marked the way a printed index is: a rule. */}
                  <span
                    aria-hidden
                    className={`absolute inset-x-3 top-0 h-[2px] bg-primary transition-opacity duration-300 ${
                      active ? "opacity-100" : "opacity-0"
                    }`}
                  />

                  {item.href === "/profile" && signedIn ? (
                    /* Signed in: the tab wears your avatar instead of the icon. */
                    <span
                      aria-hidden
                      className={`grid size-[20px] shrink-0 place-items-center overflow-hidden rounded-[2px] bg-gradient-to-br ${profileAccentGradient(
                        profile.accent,
                      )} text-[8px] font-bold text-white ${
                        active ? "ring-2 ring-primary" : "ring-1 ring-foreground/25"
                      }`}
                    >
                      {profileInitials(profile.displayName)}
                    </span>
                  ) : (
                    <item.icon
                      aria-hidden
                      stroke={active ? 2.1 : 1.6}
                      className="size-[20px] shrink-0"
                    />
                  )}

                  {showLabel ? (
                    <span
                      className={`eyebrow max-w-full truncate px-0.5 text-center text-[8.5px] tracking-[0.14em] ${
                        active ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {item.label}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
