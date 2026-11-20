"use client";

import { APP_NAME } from "@music/shared";
import { IconChevronLeft, IconSearch, IconSettings, IconWaveSine } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { usePreferences } from "@/hooks/usePreferences";
import { pageTitle } from "@/lib/pageTitle";

import { ModeToggle } from "./ModeToggle";

const iconButton =
  "grid size-9 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60";

function iconTone(active: boolean) {
  return active
    ? "bg-secondary text-foreground"
    : "text-muted-foreground hover:bg-secondary hover:text-foreground";
}

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { preferences } = usePreferences();
  const [collapsed, setCollapsed] = useState(false);
  const lastY = useRef(0);
  const frame = useRef(0);

  const searchActive = pathname.startsWith("/search");
  const settingsActive = pathname.startsWith("/settings");

  /* Search and Settings are not tabs: they get their own title bar, and the app
     header leaves entirely instead of stacking a second title above it. */
  const sectionBar = searchActive || settingsActive;
  const backFallback = pathname.startsWith("/settings/") ? "/settings" : "/";

  const width = preferences.contentWidth === "wide" ? "max-w-7xl" : "max-w-5xl";

  /* A new screen always starts with the full bar. */
  useEffect(() => {
    if (pathname === "") {
      return;
    }

    setCollapsed(false);
    lastY.current = window.scrollY;
  }, [pathname]);

  /* Swiping up (scrolling down) tucks the tab bar away; any upward flick brings
     it back, and the very top of the page always shows it. */
  useEffect(() => {
    if (!preferences.autoHideHeader || sectionBar) {
      setCollapsed(false);
      return;
    }

    lastY.current = window.scrollY;

    function handleScroll() {
      if (frame.current) {
        return;
      }

      frame.current = window.requestAnimationFrame(() => {
        frame.current = 0;

        const y = window.scrollY;
        const delta = y - lastY.current;

        if (y < 32) {
          setCollapsed(false);
        } else if (delta > 8) {
          setCollapsed(true);
        } else if (delta < -8) {
          setCollapsed(false);
        }

        lastY.current = y;
      });
    }

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [preferences.autoHideHeader, sectionBar]);

  /* Back goes to whichever screen you actually came from; only a deep link has
     no history, and that falls back to Settings or Home rather than leaving. */
  function goBack() {
    const state = window.history.state as { idx?: number } | null;

    if ((state?.idx ?? 0) > 0) {
      router.back();
      return;
    }

    router.push(backFallback);
  }

  const barStyle = {
    backgroundColor:
      "color-mix(in oklab, var(--background) calc(var(--glass-alpha, 0.85) * 100%), transparent)",
  };

  if (sectionBar) {
    return (
      <header
        className="sticky top-0 z-30 border-b border-border/60 backdrop-blur-xl"
        style={barStyle}
      >
        <div className={`relative mx-auto flex h-14 w-full items-center px-3 ${width}`}>
          <button
            type="button"
            onClick={goBack}
            aria-label={`Back to ${pageTitle(backFallback)}`}
            className="-ml-1.5 grid size-9 shrink-0 place-items-center rounded-md text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
          >
            <IconChevronLeft aria-hidden stroke={2.1} className="size-5" />
          </button>

          <h1 className="pointer-events-none absolute inset-x-14 truncate text-center text-[17px] font-semibold tracking-tight">
            {pageTitle(pathname)}
          </h1>
        </div>
      </header>
    );
  }

  return (
    <header
      className="sticky top-0 z-30 border-b border-border/60 backdrop-blur-xl"
      style={barStyle}
    >
      <div className={`relative mx-auto flex h-14 w-full items-center gap-1 px-3 ${width}`}>
        <div
          className={`flex w-full items-center gap-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            collapsed ? "pointer-events-none -translate-y-4 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          <Link
            href="/"
            className="mr-auto flex items-center gap-2 rounded-md px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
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

        {/* The bar leaves; the screen name takes the middle of the same strip. */}
        <p
          aria-hidden={!collapsed}
          className={`pointer-events-none absolute inset-x-0 flex justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            collapsed ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
          }`}
        >
          <span className="text-[15px] font-semibold tracking-tight">{pageTitle(pathname)}</span>
        </p>
      </div>
    </header>
  );
}
