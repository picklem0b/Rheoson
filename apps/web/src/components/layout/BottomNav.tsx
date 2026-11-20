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
      <ul className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border/60 bg-background/85 p-1.5 shadow-lg shadow-black/25 backdrop-blur-xl">
        {primaryNav.map((item) => {
          const active = isActivePath(pathname, item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="group relative grid size-11 place-items-center rounded-full outline-none transition-all duration-200 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <span
                  aria-hidden
                  className={`absolute inset-0 rounded-full bg-primary/25 blur-md transition-opacity duration-300 ${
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
                <span className="sr-only">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
