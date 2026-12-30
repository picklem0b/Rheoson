/**
 * Recent search history stored in expo-sqlite key-value storage.
 * Keeps up to eight trimmed, case-insensitively unique queries, newest first.
 * Storage failures never throw into the Search screen.
 */
import Storage from 'expo-sqlite/kv-store';

export const RECENT_SEARCHES_STORAGE_KEY = 'rheoson.search.recent.v1';
export const MAX_RECENT_SEARCHES = 8;

function normalizeQuery(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function parseRecentSearches(raw: string | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') {
        continue;
      }
      const clean = normalizeQuery(item);
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) {
        continue;
      }
      seen.add(key);
      result.push(clean);
      if (result.length >= MAX_RECENT_SEARCHES) {
        break;
      }
    }
    return result;
  } catch {
    return [];
  }
}

async function saveSearches(items: string[]): Promise<void> {
  try {
    await Storage.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_RECENT_SEARCHES)),
    );
  } catch {
    // Search still works when storage is unavailable.
  }
}

export const recentSearchesStore = {
  async load(): Promise<string[]> {
    try {
      return parseRecentSearches(await Storage.getItem(RECENT_SEARCHES_STORAGE_KEY));
    } catch {
      return [];
    }
  },

  async add(query: string): Promise<string[]> {
    const clean = normalizeQuery(query);
    if (!clean) {
      return this.load();
    }
    const current = await this.load();
    const next = [
      clean,
      ...current.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, MAX_RECENT_SEARCHES);
    await saveSearches(next);
    return next;
  },

  async remove(query: string): Promise<string[]> {
    const clean = normalizeQuery(query).toLowerCase();
    const current = await this.load();
    const next = current.filter((item) => item.toLowerCase() !== clean);
    await saveSearches(next);
    return next;
  },

  async clear(): Promise<string[]> {
    await saveSearches([]);
    return [];
  },
};
