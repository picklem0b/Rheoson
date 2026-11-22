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
  "flex shrink-0 items-center gap-0.5 rounded-full border border-foreground/15 bg-card/70 p-1 shadow-[var(--shadow-sheet)]";

/* A printed rule is drawn twice: a heavy line with a hairline beneath it. */
const doubleRule =
  "pointer-events-none absolute inset-x-0 top-full h-[3px] border-b border-foreground/30";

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
  /* The settings index is the contents page, not a second masthead: it reads
     "Overview" so the page's own title is not printed twice. */
  const title = pathname === "/settings" ? "Overview" : pageTitle(pathname);
  const crumb = searchActive ? "Catalogue" : settingsActive ? "Settings · this device" : APP_NAME;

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

  return (
    <>
      {sectionBar ? (
        /* A ruled section masthead: the parent page above, the section name
           set in the display face, and the folio on the right. */
        <header className="sticky top-0 z-30 border-b-2 border-foreground/70 bg-background/95 backdrop-blur lg:hidden">
          <div
            className={`relative mx-auto flex min-h-[4.25rem] w-full items-center gap-3 px-4 ${width}`}
          >
            <button
              type="button"
              onClick={goBack}
              aria-label={`Back to ${pageTitle(backFallback)}`}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground/25 text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-90"
            >
              <IconChevronLeft aria-hidden stroke={2} className="size-[18px]" />
            </button>

            <div className="min-w-0 flex-1 py-2.5">
              <p className="eyebrow flex items-center gap-1.5 truncate text-[7.5px] tracking-[0.2em] text-muted-foreground">
                <span aria-hidden className="size-1 shrink-0 rounded-full bg-primary" />
                {crumb}
              </p>
              <h1 className="mt-1.5 truncate font-display text-[23px] leading-none tracking-[-0.015em]">
                {title}
              </h1>
            </div>

            <span
              aria-hidden
              className="eyebrow shrink-0 rounded-[3px] border border-foreground/20 px-1.5 py-1 font-mono text-[7.5px] tracking-[0.16em] text-primary"
            >
              RHS
            </span>
          </div>

          <span aria-hidden className={doubleRule} />
        </header>
      ) : (
        <header className="sticky top-0 z-30 border-b-2 border-foreground/70 bg-background/95 backdrop-blur lg:hidden">
          <div
            className={`relative mx-auto flex h-[4.25rem] w-full items-center gap-2 px-4 ${width}`}
          >
            <div
              className={`flex w-full items-center gap-2 transition-[background-color,border-color,color,box-shadow,opacity,transform] ${spring} ${
                collapsed
                  ? "pointer-events-none -translate-y-1 opacity-0"
                  : "translate-y-0 opacity-100"
              }`}
            >
              <Link
                href="/"
                aria-label={`${APP_NAME} home`}
                className="group mr-auto flex flex-col justify-center rounded-[3px] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span className="flex items-center gap-1.5 leading-none">
                  <span className="font-display text-[25px] leading-none tracking-[-0.025em]">
                    {APP_NAME}
                  </span>
                  <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                </span>
                <span className="eyebrow mt-1.5 leading-none text-[7px] tracking-[0.28em] text-muted-foreground">
                  open radio
                </span>
              </Link>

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
            </div>

            {/* The masthead leaves; the section name sits in the same ruled strip. */}
            <p
              aria-hidden={!collapsed}
              className={`pointer-events-none absolute inset-x-0 flex items-center justify-center gap-2 transition-[background-color,border-color,color,box-shadow,opacity,transform] ${spring} ${
                collapsed ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
              }`}
            >
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              <span className="font-display text-[19px] leading-none tracking-[-0.01em]">
                {title}
              </span>
            </p>
          </div>

          <span aria-hidden className={doubleRule} />
        </header>
      )}

      {/* Desktop running head: the rail already names the app, so this strip
          carries the page name and the three house controls. */}
      <header className="sticky top-0 z-30 hidden border-b-2 border-foreground/70 bg-background/95 backdrop-blur lg:block">
        <div className={`mx-auto flex h-[4.5rem] w-full items-center gap-4 px-8 ${width}`}>
          <div className="min-w-0 flex-1">
            <p className="eyebrow flex items-center gap-1.5 truncate text-[7.5px] tracking-[0.2em] text-muted-foreground">
              <span aria-hidden className="size-1 shrink-0 rounded-full bg-primary" />
              {crumb} · printed locally
            </p>
            <p className="mt-1.5 truncate font-display text-[26px] leading-none tracking-[-0.02em]">
              {title}
            </p>
          </div>

          <div className={actionCapsule}>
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
        </div>

        <span aria-hidden className={doubleRule} />
      </header>
    </>
  );
}
