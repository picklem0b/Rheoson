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
  "relative grid size-9 place-items-center rounded-lg outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95";

function iconTone(active: boolean) {
  return active
    ? "bg-primary/15 text-primary ring-1 ring-primary/25"
    : "text-muted-foreground hover:bg-secondary hover:text-foreground";
}

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { preferences } = usePreferences();
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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

  /* Once the page has moved, the bar earns a hairline and a soft shadow, so it
     reads as a layer above the content instead of a seam in it. */
  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 4);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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

  const frameTone = scrolled
    ? "border-border/70 shadow-[0_14px_30px_-26px_rgba(0,0,0,0.85)]"
    : "border-transparent";

  if (sectionBar) {
    return (
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl backdrop-saturate-150 transition-[border-color,box-shadow] duration-500 ${frameTone}`}
        style={barStyle}
      >
        <div className={`relative mx-auto flex h-14 w-full items-center px-3 ${width}`}>
          <button
            type="button"
            onClick={goBack}
            aria-label={`Back to ${pageTitle(backFallback)}`}
            className="-ml-1.5 grid size-9 shrink-0 place-items-center rounded-full text-foreground outline-none transition-all duration-200 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-90"
          >
            <IconChevronLeft aria-hidden stroke={2.1} className="size-5" />
          </button>

          <h1 className="pointer-events-none absolute inset-x-14 truncate text-center text-[16px] font-semibold tracking-tight">
            {pageTitle(pathname)}
          </h1>
        </div>
      </header>
    );
  }

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl backdrop-saturate-150 transition-[border-color,box-shadow] duration-500 ${frameTone}`}
      style={barStyle}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-foreground/15 to-transparent"
      />

      <div
        className={`relative mx-auto flex w-full items-center px-3 ${width} ${
          collapsed ? "h-12" : "h-14"
        } transition-[height] ${spring}`}
      >
        <div
          className={`flex w-full items-center gap-1 transition-all ${spring} ${
            collapsed
              ? "pointer-events-none -translate-y-1 scale-[0.98] opacity-0"
              : "translate-y-0 scale-100 opacity-100"
          }`}
        >
          <Link
            href="/"
            aria-label={`${APP_NAME} home`}
            className="group mr-auto flex items-center gap-2 rounded-lg px-0.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span className="relative grid size-7 place-items-center overflow-hidden rounded-lg bg-card shadow-[0_8px_20px_-10px_var(--primary)] ring-1 ring-primary/40 transition-transform duration-300 group-hover:scale-105">
              {/* biome-ignore lint/performance/noImgElement: the brand mark is a static asset */}
              <img src="/assets/logo.png" alt="" className="size-full object-cover" />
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
          className={`pointer-events-none absolute inset-x-0 flex justify-center transition-all ${spring} ${
            collapsed ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
          }`}
        >
          <span className="rounded-full bg-secondary/70 px-3 py-1 text-[12px] font-semibold tracking-tight ring-1 ring-border/50 backdrop-blur">
            {pageTitle(pathname)}
          </span>
        </p>
      </div>
    </header>
  );
}
