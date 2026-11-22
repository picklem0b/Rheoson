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
  "relative grid size-9 place-items-center rounded-full outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-95";

/* The three house controls sit in one hairline capsule, the same language as
   the dock at the foot of the page. */
const actionCapsule =
  "flex shrink-0 items-center gap-0.5 rounded-full border border-foreground/10 bg-background/40 p-1";

function iconTone(active: boolean) {
  return active ? "text-foreground" : "text-muted-foreground hover:text-foreground";
}

/**
 * One header for every screen. The home screen carries the wordmark and the
 * three controls; every other screen swaps the wordmark for a back button and
 * the name of the screen, so leaving a full-screen view is always the same
 * gesture in the same corner.
 */
export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { preferences } = usePreferences();
  const [collapsed, setCollapsed] = useState(false);
  const lastY = useRef(0);
  const frame = useRef(0);

  const home = pathname === "/";
  const searchActive = pathname.startsWith("/search");
  const settingsActive = pathname.startsWith("/settings");
  const title = pageTitle(pathname);
  /* A deep link has no history behind it, so the fallback names the screen it
     belongs to: a settings page returns to Settings, a nested library screen to
     the Library. Everything else lands on Home. */
  const backFallback = pathname.startsWith("/settings/")
    ? "/settings"
    : pathname.startsWith("/library/")
      ? "/library"
      : "/";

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
    if (!preferences.autoHideHeader) {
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
  }, [preferences.autoHideHeader]);

  /* Back goes to whichever screen you actually came from; only a deep link has
     no history, and that falls back rather than leaving the app. */
  function goBack() {
    const state = window.history.state as { idx?: number } | null;

    if ((state?.idx ?? 0) > 0) {
      router.back();
      return;
    }

    router.push(backFallback);
  }

  return (
    <header className="glass sticky top-0 z-30 rounded-none lg:rounded-none">
      <div
        className={`relative mx-auto flex min-h-[4.25rem] w-full items-center gap-2 px-3 lg:min-h-[4.5rem] lg:px-8 ${width}`}
      >
        <div
          className={`flex min-w-0 flex-1 items-center gap-2.5 transition-[opacity,transform] ${spring} ${
            collapsed ? "pointer-events-none -translate-y-1 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          {home ? null : (
            <button
              type="button"
              onClick={goBack}
              aria-label={`Back from ${title}`}
              title="Back"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground/15 bg-background/45 text-foreground outline-none transition-[background-color,transform] hover:bg-foreground/[0.07] active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <IconChevronLeft aria-hidden stroke={2} className="size-[18px]" />
            </button>
          )}

          {home ? (
            <Link
              href="/"
              aria-label={`${APP_NAME} home`}
              className="mr-auto min-w-0 rounded-[3px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="block truncate font-display text-[26px] leading-none tracking-[-0.025em]">
                {APP_NAME}
              </span>
            </Link>
          ) : (
            <h1 className="min-w-0 flex-1 truncate font-display text-[25px] leading-none tracking-[-0.02em] lg:text-[27px]">
              {title}
            </h1>
          )}
        </div>

        <div className={actionCapsule}>
          <ModeToggle />

          <Link
            href="/search"
            aria-label="Search"
            aria-current={searchActive ? "page" : undefined}
            className={`${iconButton} ${iconTone(searchActive)}`}
          >
            <IconSearch aria-hidden stroke={1.7} className="size-[17px]" />
          </Link>

          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={settingsActive ? "page" : undefined}
            className={`${iconButton} ${iconTone(settingsActive)}`}
          >
            <IconSettings aria-hidden stroke={1.7} className="size-[17px]" />
          </Link>
        </div>

        {/* Collapsed, the bar keeps only the name of the screen, floating in the
            middle of the glass. */}
        <p
          aria-hidden={!collapsed}
          className={`pointer-events-none absolute inset-0 grid place-items-center px-16 transition-[opacity,transform] ${spring} ${
            collapsed ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          }`}
        >
          <span className="truncate font-display text-[16px] leading-none tracking-[-0.01em]">
            {home ? APP_NAME : title}
          </span>
        </p>
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-foreground/15"
      />
    </header>
  );
}
