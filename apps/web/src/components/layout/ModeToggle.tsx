"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";

import { usePreferences } from "@/hooks/usePreferences";
import {
  defaultTheme,
  isDarkTheme,
  modePartner,
  readThemeBackground,
  type ThemeName,
  themeClassNames,
} from "@/lib/themes";

/** Fallback sweep: the wipe covers the viewport at ~55% of its run. */
const SWEEP_MS = 980;
const SWAP_MS = 520;
const END_MS = 1020;

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Writes the class next-themes would write, inside the View Transition update
 * callback. next-themes applies its class in an effect, which runs after the
 * callback returns — the incoming snapshot would otherwise be the old palette.
 */
function applyThemeClass(name: ThemeName): void {
  const root = document.documentElement;

  for (const token of Object.values(themeClassNames)) {
    root.classList.remove(token);
  }

  root.classList.add(themeClassNames[name]);
  root.style.colorScheme = isDarkTheme(name) ? "dark" : "light";
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ModeToggle() {
  const { theme, setTheme } = useTheme();
  const { preferences } = usePreferences();
  const [portalReady, setPortalReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sweep, setSweep] = useState<{ key: number; color: string } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    setPortalReady(true);
    setMounted(true);
  }, []);

  useEffect(() => {
    const pending = timers.current;

    return () => {
      for (const timer of pending) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  // next-themes only knows the stored theme on the client, so the first render
  // (and therefore hydration) must use the default.
  const current = (mounted ? (theme ?? defaultTheme) : defaultTheme) as ThemeName;
  const dark = isDarkTheme(current);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";

  function startFallbackSweep(target: ThemeName) {
    setSweep({ key: Date.now(), color: readThemeBackground(target) });
    timers.current.push(
      window.setTimeout(() => setTheme(target), SWAP_MS),
      window.setTimeout(() => setSweep(null), END_MS),
    );
  }

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (busy) {
      return;
    }

    const target = modePartner(current);

    if (preferences.reduceMotion || prefersReducedMotion()) {
      setTheme(target);
      return;
    }

    const doc = document as ViewTransitionDocument;

    if (typeof doc.startViewTransition !== "function") {
      startFallbackSweep(target);
      return;
    }

    /* Grow the circle from the button, far enough to cover the far corner. */
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const root = document.documentElement;

    root.style.setProperty("--sweep-x", `${x}px`);
    root.style.setProperty("--sweep-y", `${y}px`);
    root.style.setProperty("--sweep-radius", `${radius}px`);
    setBusy(true);

    const transition = doc.startViewTransition(() => {
      flushSync(() => setTheme(target));
      applyThemeClass(target);
    });

    void transition.finished.catch(() => undefined).finally(() => setBusy(false));
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        title={label}
        className="group grid size-9 place-items-center rounded-full text-muted-foreground outline-none transition-colors duration-300 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95"
      >
        <span className="relative grid size-[18px] place-items-center">
          <IconSun
            aria-hidden
            stroke={1.7}
            className={`absolute size-[18px] transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] ${
              dark ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-50 opacity-0"
            }`}
          />
          <IconMoon
            aria-hidden
            stroke={1.7}
            className={`absolute size-[18px] transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] ${
              dark ? "-rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
            }`}
          />
        </span>
      </button>

      {portalReady && sweep
        ? createPortal(
            <>
              {/* Bloom: a soft halo that trails the wipe so the edge never looks cut. */}
              <span
                key={`glow-${sweep.key}`}
                aria-hidden
                className="pointer-events-none fixed top-0 right-0 z-[79] size-[300vmax] rounded-full"
                style={{
                  background: `radial-gradient(circle, ${sweep.color} 0%, ${sweep.color} 62%, transparent 78%)`,
                  filter: "blur(48px)",
                  translate: "50% -50%",
                  animation: `modeSweepGlow ${SWEEP_MS}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
                  willChange: "transform, opacity",
                }}
              />

              {/* Wipe: the solid cover that swaps the theme underneath itself. */}
              <span
                key={sweep.key}
                aria-hidden
                className="pointer-events-none fixed top-0 right-0 z-[80] size-[300vmax] rounded-full"
                style={{
                  backgroundColor: sweep.color,
                  translate: "50% -50%",
                  animation: `modeSweep ${SWEEP_MS}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
                  willChange: "transform, opacity",
                }}
              />
            </>,
            document.body,
          )
        : null}
    </>
  );
}
