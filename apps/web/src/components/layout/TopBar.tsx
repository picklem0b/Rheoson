"use client";

import { APP_NAME } from "@music/shared";
import { IconChevronLeft, IconSearch, IconSettings } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { usePreferences } from "@/hooks/usePreferences";
import { pageTitle } from "@/lib/pageTitle";

import { ModeToggle } from "./ModeToggle";

const spring = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]";

const iconButton =
  "relative grid size-10 place-items-center rounded-[3px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-95";

function iconTone(active: boolean) {
  return active ? "text-foreground" : "text-muted-foreground hover:text-foreground";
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

  /* Search and Settings are not tabs: they get their own masthead, and the app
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

  /* Swiping up (scrolling down) tucks the masthead away; any upward flick
     brings it back, and the very top of the page always shows it. */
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

  if (sectionBar) {
    return (
      <header className="sticky top-0 z-30 border-b border-foreground/55 bg-background">
        <div className={`relative mx-auto flex h-14 w-full items-center px-3 ${width}`}>
          <button
            type="button"
            onClick={goBack}
            aria-label={`Back to ${pageTitle(backFallback)}`}
            className="-ml-1 grid size-10 shrink-0 place-items-center rounded-[3px] text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-90"
          >
            <IconChevronLeft aria-hidden stroke={2} className="size-5" />
          </button>

          <h1 className="pointer-events-none absolute inset-x-16 truncate text-center font-display text-[20px] leading-none">
            {pageTitle(pathname)}
          </h1>

          <span aria-hidden className="eyebrow ml-auto tracking-[0.22em]">
            {APP_NAME}
          </span>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-foreground/55 bg-background">
      <div className={`relative mx-auto flex h-14 w-full items-center px-4 ${width}`}>
        <div
          className={`flex w-full items-center gap-1 transition-[background-color,border-color,color,box-shadow,opacity,transform] ${spring} ${
            collapsed ? "pointer-events-none -translate-y-1 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          <Link
            href="/"
            aria-label={`${APP_NAME} home`}
            className="group mr-auto flex items-baseline gap-2 rounded-[3px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <span className="font-display text-[24px] leading-none tracking-[-0.015em]">
              {APP_NAME}
            </span>
            <span className="eyebrow hidden leading-none text-primary min-[380px]:inline">
              open radio
            </span>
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

        {/* The masthead leaves; the section name sits in the same ruled strip. */}
        <p
          aria-hidden={!collapsed}
          className={`pointer-events-none absolute inset-x-0 flex items-center justify-center gap-2 transition-[background-color,border-color,color,box-shadow,opacity,transform] ${spring} ${
            collapsed ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
          }`}
        >
          <span className="size-1.5 rounded-full bg-primary" />
          <span className="eyebrow tracking-[0.2em] text-foreground">{pageTitle(pathname)}</span>
        </p>
      </div>
    </header>
  );
}
