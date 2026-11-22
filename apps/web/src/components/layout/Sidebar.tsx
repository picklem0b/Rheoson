"use client";

import { APP_NAME } from "@music/shared";
import { IconArrowUpRight, IconSearch, IconSettings } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath, primaryNav } from "@/lib/navItems";

/**
 * The desktop rail. A phone gets a floor dock; a wide window gets a contents
 * column down the left, and the player keeps the bottom of the page beside it
 * instead of floating over the content.
 */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="glass fixed inset-y-0 left-0 z-40 hidden w-[15.5rem] flex-col rounded-none border-y-0 border-l-0 lg:flex">
      <div className="border-b border-foreground/20 px-5 py-4">
        <Link
          href="/"
          aria-label={`${APP_NAME} home`}
          className="group flex items-baseline gap-2 rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="font-display text-[28px] leading-none tracking-[-0.015em]">
            {APP_NAME}
          </span>
        </Link>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          A free player for the open catalogue.
        </p>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-0.5">
          {primaryNav.map((item) => {
            const active = isActivePath(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center gap-2.5 rounded-[10px] py-2 pr-2 pl-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                    active
                      ? "bg-foreground/[0.07] text-foreground"
                      : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-primary transition-opacity ${
                      active ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <item.icon
                    aria-hidden
                    stroke={active ? 2 : 1.6}
                    className={`size-[17px] shrink-0 ${active ? "text-primary" : ""}`}
                  />
                  <span className="flex-1 truncate text-[13px] leading-none font-medium">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 border-t border-foreground/20 pt-3">
          <ul className="flex flex-col gap-0.5">
            <li>
              <Link
                href="/search"
                aria-current={pathname.startsWith("/search") ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-[10px] py-2 pr-2 pl-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  pathname.startsWith("/search")
                    ? "bg-foreground/[0.07] text-foreground"
                    : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                }`}
              >
                <IconSearch aria-hidden stroke={1.6} className="size-[17px] shrink-0" />
                Search
              </Link>
            </li>
            <li>
              <Link
                href="/settings"
                aria-current={pathname.startsWith("/settings") ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-[10px] py-2 pr-2 pl-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  pathname.startsWith("/settings")
                    ? "bg-foreground/[0.07] text-foreground"
                    : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                }`}
              >
                <IconSettings aria-hidden stroke={1.6} className="size-[17px] shrink-0" />
                Settings
              </Link>
            </li>
            <li>
              <Link
                href="/welcome"
                className="group flex items-center gap-2.5 rounded-[10px] py-2 pr-2 pl-2.5 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <IconArrowUpRight
                  aria-hidden
                  stroke={1.6}
                  className="size-[17px] shrink-0 transition-transform group-hover:-translate-y-0.5"
                />
                Front page
              </Link>
            </li>
          </ul>
        </div>
      </nav>
    </aside>
  );
}
