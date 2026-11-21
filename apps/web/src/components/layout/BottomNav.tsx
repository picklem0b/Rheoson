"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePreferences } from "@/hooks/usePreferences";
import { useProfile } from "@/hooks/useProfile";
import { isActivePath, primaryNav } from "@/lib/navItems";
import { defaultProfile, profileAccentGradient, profileInitials } from "@/lib/profile";

type BottomNavProps = {
  placement: "top" | "bottom";
  /** The seek strip lives inside the dock, under the tabs. */
  children?: React.ReactNode;
  /** Cards that sit above the dock in the same bottom stack, e.g. the player. */
  above?: React.ReactNode;
};

const spring = "duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]";

export function BottomNav({ placement, children, above }: BottomNavProps) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const profile = useProfile();
  /* Clerk is not installed yet, so a profile with a real name stands in for a
     signed-in account. When the session lands, read this from the user there. */
  const signedIn =
    profile.displayName !== defaultProfile.displayName || profile.handle !== defaultProfile.handle;
  const style = preferences.navStyle;
  const alwaysLabelled = preferences.navLabelMode === "always";
  const compact = style === "minimal" || !alwaysLabelled;

  /* With the seek strip inside, the dock is a panel rather than a pill: the
     tighter radius keeps the tabs and the progress row reading as one block. */
  const combined = Boolean(children);
  const shell =
    style === "flat"
      ? "rounded-none border-x-0 border-t-0 border-b border-border/60 px-1 py-1 shadow-[0_10px_30px_-20px_rgba(0,0,0,0.6)]"
      : combined
        ? "rounded-[5px] px-2 pt-1.5 pb-0"
        : style === "minimal"
          ? "rounded-full px-1.5 py-1.5"
          : "rounded-[1.9rem] px-2 py-1.5";

  return (
    <nav
      aria-label="Primary"
      className={
        placement === "top"
          ? "z-30 flex justify-center px-3 pt-3 pb-1"
          : "pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      }
    >
      {above}

      <div
        className={`glass ${placement === "bottom" ? "pointer-events-auto" : ""} relative flex w-full max-w-sm flex-col overflow-hidden border border-border/50 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.65)] backdrop-blur-2xl backdrop-saturate-150 ${shell}`}
      >
        {/* iOS-style hairline: a single bright edge along the top of the glass. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-foreground/25 to-transparent"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-foreground/[0.04] to-transparent"
        />

        <ul className={`relative flex items-center ${compact ? "gap-1" : "gap-0.5"}`}>
          {primaryNav.map((item) => {
            const active = isActivePath(pathname, item.href);
            const showLabel = alwaysLabelled || active;

            return (
              <li key={item.href} className={compact ? "" : "flex-1"}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={alwaysLabelled ? undefined : item.label}
                  title={alwaysLabelled ? undefined : item.label}
                  className={`group relative flex items-center justify-center outline-none transition-all ${spring} active:scale-[0.88] focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    alwaysLabelled
                      ? "w-full flex-col gap-1 rounded-2xl px-1 pt-1.5 pb-1"
                      : active
                        ? "gap-1.5 rounded-full py-2 pr-3.5 pl-3"
                        : "size-10 rounded-full"
                  }`}
                >
                  {/* The active tint slides in rather than popping. */}
                  <span
                    aria-hidden
                    className={`absolute bg-primary/15 ring-1 ring-primary/25 transition-all ${spring} ${
                      compact ? "inset-0 rounded-full" : "inset-x-1 inset-y-0.5 rounded-2xl"
                    } ${active ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}
                  />

                  {item.href === "/profile" && signedIn ? (
                    /* Signed in: the tab wears your avatar instead of the icon. */
                    <span
                      aria-hidden
                      className={`relative grid size-[21px] shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br ${profileAccentGradient(
                        profile.accent,
                      )} text-[8px] font-bold text-white transition-all ${spring} ${
                        active
                          ? "-translate-y-px ring-2 ring-primary ring-offset-1 ring-offset-background"
                          : "ring-1 ring-border/70 group-hover:ring-foreground/40"
                      }`}
                    >
                      {profileInitials(profile.displayName)}
                    </span>
                  ) : (
                    <item.icon
                      aria-hidden
                      stroke={active ? 2.1 : 1.6}
                      className={`relative size-[21px] shrink-0 transition-all ${spring} ${
                        active
                          ? "-translate-y-px text-primary drop-shadow-[0_0_12px_var(--primary)]"
                          : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    />
                  )}

                  {showLabel ? (
                    <span
                      className={`relative whitespace-nowrap transition-all ${spring} ${
                        alwaysLabelled
                          ? "max-w-full truncate text-[10px] leading-none tracking-tight"
                          : "text-xs"
                      } ${
                        active
                          ? "font-semibold text-primary"
                          : "font-medium text-muted-foreground group-hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </span>
                  ) : (
                    <span className="sr-only">{item.label}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        {children}
      </div>
    </nav>
  );
}
