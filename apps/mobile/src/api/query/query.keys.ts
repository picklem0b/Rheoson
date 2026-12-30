/**
 * Central query-key factory. Hooks and mutations use these keys so cache
 * invalidation reaches every screen that shows the same data.
 */

/** Lowercases and collapses whitespace so ' Daft  Punk ' and 'daft punk' share one cache entry. */
export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Trims remote IDs so equivalent playlist and track keys share cache entries. */
export function normalizeQueryId(value: string): string {
  return value.trim();
}

export const queryKeys = {
  feed: {
    all: () => ['feed'] as const,
    home: () => ['feed', 'home'] as const,
    chip: (
      title: string,
      browseId?: string | null,
      params?: string | null,
    ) => ['feed', 'chip', title, browseId ?? null, params ?? null] as const,
  },
  search: {
    all: () => ['search'] as const,
    songs: (query: string, limit?: number) =>
      ['search', 'songs', normalizeSearchQuery(query), limit ?? null] as const,
    artists: (query: string, limit?: number) =>
      ['search', 'artists', normalizeSearchQuery(query), limit ?? null] as const,
    albums: (query: string, limit?: number) =>
      ['search', 'albums', normalizeSearchQuery(query), limit ?? null] as const,
    playlists: (query: string, limit?: number) =>
      ['search', 'playlists', normalizeSearchQuery(query), limit ?? null] as const,
    suggestions: (query: string) =>
      ['search', 'suggestions', normalizeSearchQuery(query)] as const,
  },
  playlists: {
    all: () => ['playlists'] as const,
    saved: () => ['playlists', 'saved'] as const,
    remote: (id: string) => ['playlists', 'remote', normalizeQueryId(id)] as const,
  },
  liked: () => ['liked'] as const,
  likedSongs: () => ['liked', 'songs'] as const,
  history: {
    all: () => ['history'] as const,
    recent: (limit?: number) => ['history', 'recent', limit ?? null] as const,
  },
  stats: {
    all: () => ['stats'] as const,
    summary: () => ['stats', 'summary'] as const,
    track: (trackKey: string) => ['stats', 'track', normalizeQueryId(trackKey)] as const,
  },
  downloads: {
    all: () => ['downloads'] as const,
    list: () => ['downloads', 'list'] as const,
  },
  artwork: {
    all: () => ['artwork'] as const,
    byKey: (cacheKey: string) => ['artwork', normalizeQueryId(cacheKey)] as const,
  },
} as const;
