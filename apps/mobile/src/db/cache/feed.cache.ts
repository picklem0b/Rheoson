/**
 * Disk cache for the last good home feed page, stored in expo-sqlite kv-store.
 * The payload is versioned and validated on read so corrupt or outdated JSON
 * is ignored instead of crashing offline first paint.
 */
import Storage from 'expo-sqlite/kv-store';

import type { HomeChip, HomePage, HomeShelf } from '@/types/music/music.types';

export const FEED_CACHE_KEY = 'rheoson.feed.v1';
export const FEED_CACHE_VERSION = 1;

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<unknown>;
}

export interface CachedHomeFeed {
  version: typeof FEED_CACHE_VERSION;
  savedAtMillis: number;
  page: HomePage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
  return value == null || typeof value === 'string';
}

function isValidShelf(value: unknown): value is HomeShelf {
  if (!isRecord(value)) {
    return false;
  }
  if (typeof value.title !== 'string' || !Array.isArray(value.items)) {
    return false;
  }
  if (
    !isOptionalString(value.subtitle) ||
    !isOptionalString(value.strapline) ||
    !isOptionalString(value.moreBrowseId)
  ) {
    return false;
  }
  if (
    value.sourceItemCount != null &&
    (typeof value.sourceItemCount !== 'number' || !Number.isFinite(value.sourceItemCount))
  ) {
    return false;
  }
  return value.items.every((item) => isRecord(item) && typeof item.kind === 'string');
}

function isValidChip(value: unknown): value is HomeChip {
  return (
    isRecord(value) &&
    typeof value.title === 'string' &&
    isOptionalString(value.params) &&
    isOptionalString(value.browseId)
  );
}

/** Parses and validates cached JSON. Returns null for missing, corrupt, or old-version data. */
export function parseFeedCache(raw: string | null): CachedHomeFeed | null {
  if (!raw) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) {
    return null;
  }
  if (parsed.version !== FEED_CACHE_VERSION) {
    return null;
  }
  const savedAt = parsed.savedAtMillis;
  if (typeof savedAt !== 'number' || !Number.isFinite(savedAt) || savedAt < 0) {
    return null;
  }
  if (!isRecord(parsed.page)) {
    return null;
  }
  const rawPage = parsed.page;
  if (!Array.isArray(rawPage.shelves) || !rawPage.shelves.every(isValidShelf)) {
    return null;
  }
  if (!Array.isArray(rawPage.chips) || !rawPage.chips.every(isValidChip)) {
    return null;
  }
  if (
    !isOptionalString(rawPage.continuationToken) ||
    !isOptionalString(rawPage.backgroundUrl)
  ) {
    return null;
  }
  const page: HomePage = {
    shelves: rawPage.shelves,
    chips: rawPage.chips,
  };
  if (typeof rawPage.continuationToken === 'string' || rawPage.continuationToken === null) {
    page.continuationToken = rawPage.continuationToken;
  }
  if (typeof rawPage.backgroundUrl === 'string' || rawPage.backgroundUrl === null) {
    page.backgroundUrl = rawPage.backgroundUrl;
  }
  return {
    version: FEED_CACHE_VERSION,
    savedAtMillis: savedAt,
    page,
  };
}

/** Reads, writes, and clears the home feed cache. Storage errors are swallowed so the feed still loads. */
export class FeedCache {
  constructor(
    private readonly storage: KeyValueStore = Storage,
    private readonly now: () => number = Date.now,
  ) {}

  async read(): Promise<CachedHomeFeed | null> {
    try {
      return parseFeedCache(await this.storage.getItem(FEED_CACHE_KEY));
    } catch {
      return null;
    }
  }

  async write(page: HomePage): Promise<CachedHomeFeed | null> {
    const cached: CachedHomeFeed = {
      version: FEED_CACHE_VERSION,
      savedAtMillis: this.now(),
      page,
    };
    try {
      await this.storage.setItem(FEED_CACHE_KEY, JSON.stringify(cached));
      return cached;
    } catch {
      return null;
    }
  }

  async clear(): Promise<boolean> {
    try {
      await this.storage.removeItem(FEED_CACHE_KEY);
      return true;
    } catch {
      return false;
    }
  }
}
