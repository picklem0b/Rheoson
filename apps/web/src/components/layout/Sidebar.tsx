"use client";

import { APP_NAME, APP_VERSION } from "@music/shared";
import { IconArrowUpRight, IconSearch, IconSettings } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath, primaryNav } from "@/lib/navItems";

import { ModeToggle } from "./ModeToggle";

/**
 * The desktop rail. A phone gets a floor dock; a wide window gets a printed
 * contents column down the left, and the player keeps the bottom of the page
 * beside it instead of floating over the content.
 */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[15.5rem] flex-col border-r border-foreground/45 bg-background lg:flex">
      <div className="border-b-2 border-foreground/70 px-5 py-4">
        <Link
          href="/"
          aria-label={`${APP_NAME} home`}
          className="group flex items-baseline gap-2 rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="font-display text-[28px] leading-none tracking-[-0.015em]">
            {APP_NAME}
          </span>
        </Link>
        <p className="eyebrow mt-2 text-primary">open radio</p>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          A free player for the open catalogue.
        </p>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="eyebrow px-2 pb-2 text-muted-foreground">Sections</p>

        <ul className="flex flex-col">
          {primaryNav.map((item, index) => {
            const active = isActivePath(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center gap-2.5 rounded-[2px] py-2 pr-2 pl-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                    active
                      ? "bg-foreground/[0.06] text-foreground"
                      : "text-muted-foreground hover:bg-foreground/[0.03] hover:text-foreground"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-1 left-0 w-[2px] bg-primary transition-opacity ${
                      active ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <span className="w-4 shrink-0 font-mono text-[9px] tabular-nums text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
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

        <div className="mt-6 border-t border-foreground/25 pt-3">
          <p className="eyebrow px-2 pb-2 text-muted-foreground">Elsewhere</p>

          <ul className="flex flex-col">
            <li>
              <Link
                href="/search"
                aria-current={pathname.startsWith("/search") ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-[2px] py-2 pr-2 pl-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  pathname.startsWith("/search")
                    ? "bg-foreground/[0.06] text-foreground"
                    : "text-muted-foreground hover:bg-foreground/[0.03] hover:text-foreground"
                }`}
              >
                <span className="w-4 shrink-0" />
                <IconSearch aria-hidden stroke={1.6} className="size-[17px] shrink-0" />
                Search
              </Link>
            </li>
            <li>
              <Link
                href="/settings"
                aria-current={pathname.startsWith("/settings") ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-[2px] py-2 pr-2 pl-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 ${
                  pathname.startsWith("/settings")
                    ? "bg-foreground/[0.06] text-foreground"
                    : "text-muted-foreground hover:bg-foreground/[0.03] hover:text-foreground"
                }`}
              >
                <span className="w-4 shrink-0" />
                <IconSettings aria-hidden stroke={1.6} className="size-[17px] shrink-0" />
                Settings
              </Link>
            </li>
            <li>
              <Link
                href="/welcome"
                className="group flex items-center gap-2.5 rounded-[2px] py-2 pr-2 pl-2.5 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.03] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span className="w-4 shrink-0" />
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

      <div className="flex items-center justify-between gap-2 border-t border-foreground/25 px-3 py-2.5">
        <div className="min-w-0">
          <p className="eyebrow text-[8px]">v{APP_VERSION}</p>
          <p className="mt-1 truncate text-[10px] leading-none text-muted-foreground">
            Printed in your browser
          </p>
        </div>
        <ModeToggle />
      </div>
    </aside>
  );
}
