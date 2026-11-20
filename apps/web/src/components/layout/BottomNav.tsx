"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePreferences } from "@/hooks/usePreferences";
import { isActivePath, primaryNav } from "@/lib/navItems";

type BottomNavProps = {
  placement: "top" | "bottom";
};

const spring = "duration-300 ease-[cubic-bezier(0.22,1.2,0.36,1)]";

export function BottomNav({ placement }: BottomNavProps) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const style = preferences.navStyle;
  const labels = style !== "minimal";

  const shell =
    style === "flat"
      ? "rounded-none border-x-0 border-t-0 border-b border-border/60 px-1 py-1 shadow-[0_10px_30px_-20px_rgba(0,0,0,0.6)]"
      : style === "minimal"
        ? "rounded-full px-1.5 py-1.5"
        : "rounded-[1.9rem] px-2 py-1.5";

  return (
    <nav
      aria-label="Primary"
      className={
        placement === "top"
          ? "z-30 flex justify-center px-3 pt-3 pb-1"
          : "pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      }
    >
      <div
        className={`${placement === "bottom" ? "pointer-events-auto" : ""} relative flex w-full max-w-sm flex-col overflow-hidden border border-border/50 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.65)] backdrop-blur-2xl backdrop-saturate-150 ${shell}`}
        style={{
          backgroundColor:
            "color-mix(in oklab, var(--background) calc(var(--glass-alpha, 0.85) * 100%), transparent)",
        }}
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

        <ul className={`relative flex items-center ${style === "minimal" ? "gap-1" : "gap-0.5"}`}>
          {primaryNav.map((item) => {
            const active = isActivePath(pathname, item.href);

            return (
              <li key={item.href} className={style === "minimal" ? "" : "flex-1"}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={labels ? undefined : item.label}
                  title={labels ? undefined : item.label}
                  className={`group relative flex flex-col items-center justify-center outline-none transition-transform ${spring} active:scale-[0.88] focus-visible:ring-2 focus-visible:ring-ring/60 ${
                    labels ? "w-full gap-1 rounded-2xl px-1 pt-1.5 pb-1" : "size-10 rounded-full"
                  }`}
                >
                  {/* The active pill slides its tint in rather than popping. */}
                  <span
                    aria-hidden
                    className={`absolute inset-x-1 inset-y-0.5 rounded-2xl bg-primary/15 ring-1 ring-primary/25 transition-all ${spring} ${
                      active ? "scale-100 opacity-100" : "scale-90 opacity-0"
                    }`}
                  />
                  <span
                    aria-hidden
                    className={`absolute inset-x-2 bottom-0 h-px rounded-full bg-primary transition-all ${spring} ${
                      active ? "opacity-70" : "opacity-0"
                    }`}
                  />

                  <item.icon
                    aria-hidden
                    stroke={active ? 2.1 : 1.6}
                    className={`relative size-[21px] transition-all ${spring} ${
                      active
                        ? "-translate-y-px text-primary drop-shadow-[0_0_12px_var(--primary)]"
                        : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />

                  {labels ? (
                    <span
                      className={`relative max-w-full truncate text-[10px] leading-none tracking-tight transition-all ${spring} ${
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
      </div>
    </nav>
  );
}
