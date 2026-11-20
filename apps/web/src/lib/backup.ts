import {
  defaultPreferences,
  type Preferences,
  readPreferences,
  writePreferences,
} from "./preferences";
import { readSearchHistory } from "./searchHistory";

const THEME_KEY = "rheoson-theme";
const PREFERENCES_KEY = "rheoson-preferences";
const SEARCH_KEY = "rheoson-search-history";
const BACKUP_KIND = "rheoson-backup";
const BACKUP_VERSION = 1;

export type Backup = {
  kind: typeof BACKUP_KIND;
  version: number;
  exportedAt: string;
  theme: string | null;
  preferences: Preferences;
  searches: string[];
};

/** Everything this device stores that cannot be fetched again. */
export function readBackup(): Backup {
  let theme: string | null = null;

  if (typeof window !== "undefined") {
    try {
      theme = window.localStorage.getItem(THEME_KEY);
    } catch {
      theme = null;
    }
  }

  return {
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    theme,
    preferences: readPreferences(),
    searches: readSearchHistory(),
  };
}

export function backupFileName(): string {
  return `rheoson-backup-${new Date().toISOString().slice(0, 10)}.json`;
}

export function downloadBackup(): void {
  const file = new File([JSON.stringify(readBackup(), null, 2)], backupFileName(), {
    type: "application/json",
  });

  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export type RestoreResult = {
  preferences: number;
  searches: number;
  theme: boolean;
};

function isPreferences(value: unknown): value is Partial<Preferences> {
  return typeof value === "object" && value !== null;
}

/**
 * Merges a backup back in. Only known keys survive `readPreferences()`, which
 * re-validates every field, so a hand-edited file cannot inject junk.
 */
export function restoreBackup(payload: unknown): RestoreResult {
  if (typeof payload !== "object" || payload === null) {
    throw new Error("That file is not a Rheoson backup.");
  }

  const candidate = payload as Partial<Backup>;

  if (candidate.kind !== BACKUP_KIND) {
    throw new Error("That file is not a Rheoson backup.");
  }

  if (typeof window === "undefined") {
    throw new Error("Restoring needs a browser.");
  }

  const stored = isPreferences(candidate.preferences) ? candidate.preferences : {};
  writePreferences({ ...defaultPreferences, ...stored });

  const searches = Array.isArray(candidate.searches)
    ? candidate.searches.filter((entry): entry is string => typeof entry === "string")
    : [];

  window.localStorage.setItem(SEARCH_KEY, JSON.stringify(searches));

  if (typeof candidate.theme === "string" && candidate.theme.length > 0) {
    window.localStorage.setItem(THEME_KEY, candidate.theme);
  }

  return {
    preferences: Object.keys(stored).length,
    searches: searches.length,
    theme: typeof candidate.theme === "string" && candidate.theme.length > 0,
  };
}

/** Bytes stored under the app's own keys — used by the Storage page. */
export function readLocalUsage(): { bytes: number; keys: number } {
  if (typeof window === "undefined") {
    return { bytes: 0, keys: 0 };
  }

  let bytes = 0;
  let keys = 0;

  for (const key of [THEME_KEY, PREFERENCES_KEY, SEARCH_KEY]) {
    const value = window.localStorage.getItem(key);

    if (value) {
      bytes += key.length + value.length;
      keys += 1;
    }
  }

  return { bytes, keys };
}
