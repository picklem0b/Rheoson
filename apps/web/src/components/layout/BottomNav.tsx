"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePreferences } from "@/hooks/usePreferences";
import { isActivePath, primaryNav } from "@/lib/navItems";

type BottomNavProps = {
  placement: "top" | "bottom";
};

export function BottomNav({ placement }: BottomNavProps) {
  const pathname = usePathname();
  const { preferences } = usePreferences();
  const style = preferences.navStyle;
  const labels = style !== "minimal";

  const shell =
    style === "flat"
      ? "w-full border-b border-border/60 bg-background/[0.92] px-1 py-1 shadow-sm backdrop-blur-xl"
      : style === "minimal"
        ? "w-auto rounded-full border border-border/60 bg-background/[0.85] p-1.5 shadow-lg shadow-black/20 backdrop-blur-xl"
        : "w-full max-w-sm rounded-[1.75rem] border border-border/60 bg-background/[0.85] p-1.5 shadow-lg shadow-black/25 backdrop-blur-xl";

  return (
    <nav
      aria-label="Primary"
      className={
        placement === "top"
          ? "z-30 flex justify-center px-3 pt-3 pb-1"
          : "pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      }
    >
      <ul
        className={`${placement === "bottom" ? "pointer-events-auto" : ""} flex items-center gap-0.5 ${shell}`}
      >
        {primaryNav.map((item) => {
          const active = isActivePath(pathname, item.href);

          return (
            <li key={item.href} className={style === "minimal" ? "" : "flex-1"}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={labels ? undefined : item.label}
                title={labels ? undefined : item.label}
                className={`group relative flex flex-col items-center outline-none transition-all duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  labels
                    ? "w-full gap-0.5 rounded-2xl px-1 py-1.5"
                    : "size-10 justify-center rounded-full"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute inset-x-2 inset-y-0 rounded-2xl bg-primary/25 blur-md transition-opacity duration-300 ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
                <item.icon
                  aria-hidden
                  stroke={active ? 2 : 1.6}
                  className={`relative size-[22px] transition-all duration-200 ${
                    active
                      ? "text-primary drop-shadow-[0_0_10px_var(--primary)]"
                      : "text-muted-foreground group-hover:text-foreground"
                  }`}
                />
                {labels ? (
                  <span
                    className={`relative max-w-full truncate text-[10px] leading-none font-medium tracking-tight transition-all duration-200 ${
                      active
                        ? "text-primary drop-shadow-[0_0_8px_var(--primary)]"
                        : "text-muted-foreground group-hover:text-foreground"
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
    </nav>
  );
}
