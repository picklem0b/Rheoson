"use client";

import { useCallback, useEffect, useState } from "react";

import {
  type Preferences,
  readPreferences,
  resetPreferences,
  writePreferences,
} from "@/lib/preferences";

export function usePreferences() {
  const [preferences, setPreferences] = useState<Preferences>(() => readPreferences());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setPreferences(readPreferences());
    setLoaded(true);
  }, []);

  const update = useCallback(<Key extends keyof Preferences>(key: Key, value: Preferences[Key]) => {
    setPreferences((current) => {
      const next = { ...current, [key]: value };
      writePreferences(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    resetPreferences();
    setPreferences(readPreferences());
  }, []);

  return { preferences, update, reset, loaded };
}
