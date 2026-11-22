"use client";

import { useEffect } from "react";

import { usePreferences } from "@/hooks/usePreferences";
import { fontStacks, textSizes } from "@/lib/preferences";
import { getPlayerSnapshot, togglePlayback } from "@/lib/previewPlayer";
import { clearSearchHistory } from "@/lib/searchHistory";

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
    root.setAttribute("data-ui", preferences.uiStyle);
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

  /* Catalogue CDNs rotate hosts and one occasionally answers 502; a missing
     image should leave its own background, never a broken-image glyph. */
  useEffect(() => {
    function handleError(event: Event) {
      if (event.target instanceof HTMLImageElement) {
        event.target.style.visibility = "hidden";
      }
    }

    document.addEventListener("error", handleError, true);

    return () => document.removeEventListener("error", handleError, true);
  }, []);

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
