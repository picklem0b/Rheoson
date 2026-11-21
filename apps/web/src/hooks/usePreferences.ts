"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import {
  defaultPreferences,
  type Preferences,
  parsePreferences,
  readPreferences,
  resetPreferences,
  writePreferences,
} from "@/lib/preferences";

/**
 * One store for the whole app.
 *
 * Preferences used to live in each hook's own `useState`, so a page could write
 * a value while the shell (nav, accent, font, motion) kept its own stale copy
 * and nothing changed until a reload. A single snapshot plus a listener set
 * means every subscriber re-renders on the same write.
 */
let snapshot: Preferences | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): Preferences {
  if (!snapshot) {
    snapshot = readPreferences();
  }

  return snapshot;
}

function getServerSnapshot(): Preferences {
  return defaultPreferences;
}

function emit(next: Preferences): void {
  snapshot = next;
  writePreferences(next);

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Read preferences from a non-React module such as the account sync. */
export function subscribeToPreferences(listener: () => void): () => void {
  return subscribe(listener);
}

/** Adopt the account's settings; every subscriber re-renders and they persist locally. */
export function adoptPreferences(value: unknown): void {
  emit(parsePreferences(value));
}

/** Another tab wrote to the same key: adopt it instead of serving stale state. */
function handleStorage(event: StorageEvent): void {
  if (event.key !== "rheoson-preferences") {
    return;
  }

  snapshot = readPreferences();

  for (const listener of listeners) {
    listener();
  }
}

export function usePreferences() {
  const preferences = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    window.addEventListener("storage", handleStorage);

    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const update = useCallback(<Key extends keyof Preferences>(key: Key, value: Preferences[Key]) => {
    emit({ ...getSnapshot(), [key]: value });
  }, []);

  const reset = useCallback(() => {
    resetPreferences();
    snapshot = readPreferences();

    for (const listener of listeners) {
      listener();
    }
  }, []);

  return { preferences, update, reset, loaded: true };
}
