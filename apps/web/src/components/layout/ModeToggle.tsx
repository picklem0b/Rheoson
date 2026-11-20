"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { usePreferences } from "@/hooks/usePreferences";
import {
  defaultTheme,
  isDarkTheme,
  modePartner,
  readThemeBackground,
  type ThemeName,
} from "@/lib/themes";

/** The sweep covers the viewport at ~58% of its run, which is when the palette swaps. */
const SWEEP_MS = 1150;
const SWAP_MS = 640;
const END_MS = 1180;

export function ModeToggle() {
  const { theme, setTheme } = useTheme();
  const { preferences } = usePreferences();
  const [portalReady, setPortalReady] = useState(false);
  const [mounted, setMounted] = useState(false);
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
  // (and therefore hydration) must use the default. Rendering the stored value
  // straight away swapped the icon and aria-label under the server's HTML.
  const current = (mounted ? (theme ?? defaultTheme) : defaultTheme) as ThemeName;
  const dark = isDarkTheme(current);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";

  function handleClick() {
    if (sweep) {
      return;
    }

    const target = modePartner(current);

    if (preferences.reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(target);
      return;
    }

    setSweep({ key: Date.now(), color: readThemeBackground(target) });
    timers.current.push(
      window.setTimeout(() => setTheme(target), SWAP_MS),
      window.setTimeout(() => setSweep(null), END_MS),
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        title={label}
        className="grid size-9 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="relative grid size-[18px] place-items-center">
          <IconSun
            aria-hidden
            stroke={1.7}
            className={`absolute size-[18px] transition-all duration-300 ${
              dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"
            }`}
          />
          <IconMoon
            aria-hidden
            stroke={1.7}
            className={`absolute size-[18px] transition-all duration-300 ${
              dark ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
            }`}
          />
        </span>
      </button>

      {portalReady && sweep
        ? createPortal(
            <>
              {/* Bloom: a soft radial halo that softens the expanding edge. */}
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
