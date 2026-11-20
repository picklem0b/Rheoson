"use client";

import { APP_NAME } from "@music/shared";
import { IconSearch, IconSettings, IconWaveSine } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ModeToggle } from "./ModeToggle";

const iconButton =
  "grid size-9 place-items-center rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60";

function iconTone(active: boolean) {
  return active
    ? "bg-secondary text-foreground"
    : "text-muted-foreground hover:bg-secondary hover:text-foreground";
}

export function TopBar() {
  const pathname = usePathname();
  const searchActive = pathname.startsWith("/search");
  const settingsActive = pathname.startsWith("/settings");

  return (
    <header className="sticky top-0 z-30 px-3 pt-3">
      <div
        style={{
          backgroundColor:
            "color-mix(in oklab, var(--background) calc(var(--glass-alpha, 0.8) * 100%), transparent)",
        }}
        className="mx-auto flex h-14 w-full max-w-5xl items-center gap-1 rounded-2xl border border-border/60 px-2.5 shadow-sm backdrop-blur-xl"
      >
        <Link
          href="/"
          className="mr-auto flex items-center gap-2 rounded-lg px-1.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
            <IconWaveSine aria-hidden stroke={2} className="size-4" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">{APP_NAME}</span>
        </Link>

        <ModeToggle />

        <Link
          href="/search"
          aria-label="Search"
          aria-current={searchActive ? "page" : undefined}
          className={`${iconButton} ${iconTone(searchActive)}`}
        >
          <IconSearch aria-hidden stroke={1.7} className="size-[18px]" />
        </Link>

        <Link
          href="/settings"
          aria-label="Settings"
          aria-current={settingsActive ? "page" : undefined}
          className={`${iconButton} ${iconTone(settingsActive)}`}
        >
          <IconSettings aria-hidden stroke={1.7} className="size-[18px]" />
        </Link>
      </div>
    </header>
  );
}
