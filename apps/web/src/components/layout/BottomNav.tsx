"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePreferences } from "@/hooks/usePreferences";
import { useProfile } from "@/hooks/useProfile";
import { isActivePath, primaryNav } from "@/lib/navItems";
import { defaultProfile, profileAccentGradient, profileInitials } from "@/lib/profile";

type BottomNavProps = {
  placement: "top" | "bottom";
  /** The player rides in the same panel, above the tabs and the seek rule. */
  children?: React.ReactNode;
};

const spring = "duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]";

/**
 * The bottom dock is iOS-shaped: one capsule of evenly spaced tabs, each icon
 * over its label, and a raised tile behind the tab you are on. The top
 * placement is the same tab bar with the printed rule above the active one.
 */
export function BottomNav({ placement, children }: BottomNavProps) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const profile = useProfile();
  /* Clerk is not installed yet, so a profile with a real name stands in for a
     signed-in account. When the session lands, read this from the user there. */
  const signedIn =
    profile.displayName !== defaultProfile.displayName || profile.handle !== defaultProfile.handle;
  const style = preferences.navStyle;
  const docked = placement === "bottom";
  /* Minimal drops the words as well as the shadow; every other style follows
     the label setting. */
  const labelled = style !== "minimal" && preferences.navLabelMode === "always";

  return (
    <nav
      aria-label="Primary"
      className={
        docked
          ? "fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
          : "z-30 flex justify-center px-4 pt-3 pb-1"
      }
    >
      <div
        className={`relative mx-auto flex w-full flex-col overflow-hidden ${
          docked
            ? `max-w-sm rounded-[22px] border border-foreground/15 bg-card/90 backdrop-blur-xl ${
                style === "flat" ? "" : "shadow-[var(--shadow-lift)]"
              }`
            : "max-w-md rounded-[10px] border border-foreground/20 bg-background shadow-[var(--shadow-sheet)]"
        }`}
      >
        {docked ? null : (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-foreground/15"
          />
        )}

        {/* The player sits on top, the seek rule divides it from the dock. */}
        {children}

        <div className={docked ? "px-1.5 pt-1 pb-1.5" : ""}>
          <ul
            className={
              docked
                ? "flex items-stretch gap-0.5 rounded-[16px] bg-foreground/[0.055] p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.4)] ring-1 ring-foreground/[0.06] ring-inset"
                : "relative flex items-stretch"
            }
          >
            {primaryNav.map((item) => {
              const active = isActivePath(pathname, item.href);
              const showLabel = labelled || (style !== "minimal" && active);

              return (
                <li key={item.href} className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-label={showLabel ? undefined : item.label}
                    title={showLabel ? undefined : item.label}
                    className={`group relative flex flex-col items-center justify-center outline-none transition-[background-color,color,box-shadow,transform] ${spring} focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-95 ${
                      docked
                        ? `min-h-[52px] gap-0.5 rounded-[12px] px-0.5 py-1.5 ${
                            active
                              ? "bg-card text-primary shadow-[0_1px_3px_rgba(34,24,14,0.16)] ring-1 ring-foreground/10 ring-inset"
                              : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
                          }`
                        : `min-h-12 gap-1 pt-2.5 pb-2 ${
                            active
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`
                    }`}
                  >
                    {docked ? null : (
                      /* The active tab is marked the way a printed index is: a rule. */
                      <span
                        aria-hidden
                        className={`absolute inset-x-3 top-0 h-[2px] bg-primary transition-opacity duration-300 ${
                          active ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    )}

                    {item.href === "/profile" && signedIn ? (
                      /* Signed in: the tab wears your avatar instead of the icon. */
                      <span
                        aria-hidden
                        className={`grid size-[20px] shrink-0 place-items-center overflow-hidden rounded-[5px] bg-gradient-to-br ${profileAccentGradient(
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
                        stroke={active ? 2 : 1.6}
                        className={docked ? "size-[19px] shrink-0" : "size-[20px] shrink-0"}
                      />
                    )}

                    {showLabel ? (
                      <span
                        className={`eyebrow max-w-full truncate px-0.5 text-center tracking-[0.1em] ${
                          docked ? "text-[7.5px]" : "text-[8.5px]"
                        } ${active ? "text-primary" : "text-muted-foreground"}`}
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
      </div>
    </nav>
  );
}
