"use client";

import { useEffect } from "react";

import { usePreferences } from "@/hooks/usePreferences";
import { type FontChoice, textSizes } from "@/lib/preferences";
import { getPlayerSnapshot, togglePlayback } from "@/lib/previewPlayer";
import { clearSearchHistory } from "@/lib/searchHistory";

const fontStacks: Record<FontChoice, string> = {
  outfit: "var(--font-instrument), ui-sans-serif, system-ui, sans-serif",
  system: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, monospace",
};

/**
 * Applies the preferences that are not tied to one component: the accent hue,
 * the glass opacity used by the header and nav, reduced motion, the font and
 * the base text size. Everything lands on <html> so it covers every route.
 */
export function PreferencesEffects() {
  const { preferences, loaded } = usePreferences();

  useEffect(() => {
    if (!loaded) {
      return;
    }

    const root = document.documentElement;

    if (preferences.accent === "theme") {
      root.removeAttribute("data-accent");
    } else {
      root.setAttribute("data-accent", preferences.accent);
    }

    root.setAttribute("data-corners", preferences.cornerStyle);
    root.setAttribute("data-density", preferences.density);
    root.setAttribute("data-contrast", preferences.contrast);
    root.setAttribute("data-glass", preferences.glassMode);
    root.style.setProperty("--glass-alpha", `${preferences.glassOpacity}`);
    root.style.setProperty("--app-font-sans", fontStacks[preferences.fontFamily]);

    const scale = textSizes.find((size) => size.id === preferences.textSize)?.scale ?? 100;
    root.style.fontSize = `${scale}%`;

    if (preferences.reduceMotion) {
      root.setAttribute("data-reduce-motion", "true");
    } else {
      root.removeAttribute("data-reduce-motion");
    }
  }, [loaded, preferences]);

  /* A privacy switch, not a preference: the moment the app is hidden, silence. */
  useEffect(() => {
    if (!preferences.pauseWhenHidden) {
      return;
    }

    const onHidden = () => {
      if (document.visibilityState === "hidden" && getPlayerSnapshot().playingId) {
        void togglePlayback();
      }
    };

    document.addEventListener("visibilitychange", onHidden);

    return () => document.removeEventListener("visibilitychange", onHidden);
  }, [preferences.pauseWhenHidden]);

  useEffect(() => {
    if (loaded && preferences.clearSearchOnLaunch) {
      clearSearchHistory();
    }
  }, [loaded, preferences.clearSearchOnLaunch]);

  return null;
}
