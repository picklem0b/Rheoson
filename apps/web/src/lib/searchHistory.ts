import { readPreferences } from "./preferences";

const STORAGE_KEY = "rheoson-search-history";
const LIMIT = 6;

export function readSearchHistory(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      .slice(0, LIMIT);
  } catch {
    return [];
  }
}

function save(entries: string[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    return;
  }
}

export function rememberSearch(query: string): string[] {
  const trimmed = query.trim();

  if (!trimmed || !readPreferences().saveSearchHistory) {
    return readSearchHistory();
  }

  const next = [
    trimmed,
    ...readSearchHistory().filter((entry) => entry.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, LIMIT);

  save(next);

  return next;
}

export function clearSearchHistory(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}
