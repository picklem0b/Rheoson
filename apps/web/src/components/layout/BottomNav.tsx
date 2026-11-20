"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath, primaryNav } from "@/lib/navItems";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto flex w-full max-w-sm items-center gap-0.5 rounded-[1.75rem] border border-border/60 bg-background/85 p-1.5 shadow-lg shadow-black/25 backdrop-blur-xl">
        {primaryNav.map((item) => {
          const active = isActivePath(pathname, item.href);

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="group relative flex w-full flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 outline-none transition-all duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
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
                <span
                  className={`relative max-w-full truncate text-[10px] leading-none font-medium tracking-tight transition-all duration-200 ${
                    active
                      ? "text-primary drop-shadow-[0_0_8px_var(--primary)]"
                      : "text-muted-foreground group-hover:text-foreground"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
