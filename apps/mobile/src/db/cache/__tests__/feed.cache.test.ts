import {
  FEED_CACHE_KEY,
  FEED_CACHE_VERSION,
  FeedCache,
  parseFeedCache,
} from '@/db/cache/feed.cache';
import type { HomePage } from '@/types/music/music.types';

import { createMemoryKeyValueStore } from '../../__tests__/memoryKvStore';

const PAGE: HomePage = {
  shelves: [
    {
      title: 'Quick picks',
      items: [{ kind: 'track', track: { videoId: 'abcdefghijk', title: 'Song', artist: 'Artist' } }],
    },
  ],
  chips: [{ title: 'Workout', params: 'chip-params', browseId: 'FEmusic_home' }],
  continuationToken: 'NEXT',
  backgroundUrl: 'https://example.com/bg.jpg',
};

function validPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: FEED_CACHE_VERSION,
    savedAtMillis: 1234,
    page: PAGE,
    ...overrides,
  };
}

describe('feed cache parsing', () => {
  it('reads a valid cached home page', () => {
    const raw = JSON.stringify(validPayload());
    expect(parseFeedCache(raw)).toEqual({
      version: FEED_CACHE_VERSION,
      savedAtMillis: 1234,
      page: PAGE,
    });
  });

  it('rejects missing, malformed, and old payloads', () => {
    expect(parseFeedCache(null)).toBeNull();
    expect(parseFeedCache('')).toBeNull();
    expect(parseFeedCache('{bad')).toBeNull();
    expect(parseFeedCache('[]')).toBeNull();
    expect(parseFeedCache(JSON.stringify(validPayload({ version: 2 })))).toBeNull();
    expect(parseFeedCache(JSON.stringify(validPayload({ savedAtMillis: 'yesterday' })))).toBeNull();
    expect(parseFeedCache(JSON.stringify(validPayload({ savedAtMillis: -1 })))).toBeNull();
    expect(parseFeedCache(JSON.stringify(validPayload({ page: null })))).toBeNull();
    expect(
      parseFeedCache(JSON.stringify(validPayload({ page: { ...PAGE, shelves: 'none' } }))),
    ).toBeNull();
    expect(
      parseFeedCache(JSON.stringify(validPayload({ page: { ...PAGE, chips: 'none' } }))),
    ).toBeNull();
  });

  it('validates shelves, chips, and optional page fields', () => {
    expect(
      parseFeedCache(
        JSON.stringify(
          validPayload({
            page: { shelves: [{ title: 'Shelf', items: [] }], chips: [] },
          }),
        ),
      )?.page,
    ).toEqual({ shelves: [{ title: 'Shelf', items: [] }], chips: [] });
    expect(
      parseFeedCache(
        JSON.stringify(validPayload({ page: { ...PAGE, continuationToken: 42 } })),
      ),
    ).toBeNull();
    expect(
      parseFeedCache(
        JSON.stringify(validPayload({ page: { ...PAGE, backgroundUrl: {} } })),
      ),
    ).toBeNull();
    const shelfCases: unknown[] = [
      null,
      { title: 1, items: [] },
      { title: 'Shelf', items: 'none' },
      { title: 'Shelf', items: [], subtitle: 3 },
      { title: 'Shelf', items: [], strapline: 3 },
      { title: 'Shelf', items: [], moreBrowseId: 3 },
      { title: 'Shelf', items: [], sourceItemCount: 'three' },
      { title: 'Shelf', items: [], sourceItemCount: Number.NaN },
      { title: 'Shelf', items: ['bad'] },
      { title: 'Shelf', items: [{ noKind: true }] },
      { title: 'Shelf', items: [], subtitle: null, strapline: null, moreBrowseId: null, sourceItemCount: 2 },
    ];
    for (const shelf of shelfCases) {
      const parsed = parseFeedCache(
        JSON.stringify(validPayload({ page: { shelves: [shelf], chips: [] } })),
      );
      const valid =
        shelf !== null &&
        typeof shelf === 'object' &&
        (shelf as { title?: unknown }).title === 'Shelf' &&
        Array.isArray((shelf as { items?: unknown }).items) &&
        ((shelf as { items: unknown[] }).items.length === 0 ||
          typeof ((shelf as { items: unknown[] }).items[0] as { kind?: unknown })?.kind === 'string') &&
        (shelf as { subtitle?: unknown }).subtitle == null &&
        (shelf as { strapline?: unknown }).strapline == null &&
        (shelf as { moreBrowseId?: unknown }).moreBrowseId == null &&
        ((shelf as { sourceItemCount?: unknown }).sourceItemCount == null ||
          typeof (shelf as { sourceItemCount?: unknown }).sourceItemCount === 'number');
      expect(parsed !== null).toBe(valid);
    }
    const chipCases: unknown[] = [
      null,
      { title: 1 },
      { title: 'Chip', params: 2 },
      { title: 'Chip', browseId: 2 },
      { title: 'Chip', params: null, browseId: null },
    ];
    for (const chip of chipCases) {
      const parsed = parseFeedCache(
        JSON.stringify(validPayload({ page: { shelves: [], chips: [chip] } })),
      );
      expect(parsed !== null).toBe(
        chip !== null && typeof chip === 'object' && typeof (chip as { title?: unknown }).title === 'string' && (chip as { params?: unknown }).params == null && (chip as { browseId?: unknown }).browseId == null,
      );
    }
  });
});

describe('feed cache store', () => {
  it('writes and reads through the key-value store', async () => {
    const storage = createMemoryKeyValueStore();
    const cache = new FeedCache(storage, () => 555);
    const written = await cache.write(PAGE);
    expect(written).toEqual({ version: FEED_CACHE_VERSION, savedAtMillis: 555, page: PAGE });
    expect(storage.values.has(FEED_CACHE_KEY)).toBe(true);
    await expect(cache.read()).resolves.toEqual(written);
    await expect(cache.clear()).resolves.toBe(true);
    expect(storage.values.has(FEED_CACHE_KEY)).toBe(false);
    await expect(cache.read()).resolves.toBeNull();
  });

  it('swallows storage failures', async () => {
    const failing = {
      getItem: async () => {
        throw new Error('read failed');
      },
      setItem: async () => {
        throw new Error('write failed');
      },
      removeItem: async () => {
        throw new Error('clear failed');
      },
    };
    const cache = new FeedCache(failing);
    await expect(cache.read()).resolves.toBeNull();
    await expect(cache.write(PAGE)).resolves.toBeNull();
    await expect(cache.clear()).resolves.toBe(false);
  });
});
