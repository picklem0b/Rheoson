import {
  normalizeQueryId,
  normalizeSearchQuery,
  queryKeys,
} from '@/api/query/query.keys';

describe('query keys', () => {
  it('normalizes search queries for cache sharing', () => {
    expect(normalizeSearchQuery('  Daft   Punk  ')).toBe('daft punk');
    expect(normalizeSearchQuery('A\tB\nC')).toBe('a b c');
    expect(normalizeQueryId('  PLabc  ')).toBe('PLabc');
  });

  it('builds stable keys for every data surface', () => {
    expect(queryKeys.feed.all()).toEqual(['feed']);
    expect(queryKeys.feed.home()).toEqual(['feed', 'home']);
    expect(queryKeys.feed.chip('Chill', 'FEchill', 'params')).toEqual([
      'feed',
      'chip',
      'Chill',
      'FEchill',
      'params',
    ]);
    expect(queryKeys.feed.chip('Chill')).toEqual([
      'feed',
      'chip',
      'Chill',
      null,
      null,
    ]);
    expect(queryKeys.search.all()).toEqual(['search']);
    expect(queryKeys.search.songs('  Never   Gonna ')).toEqual([
      'search',
      'songs',
      'never gonna',
      null,
    ]);
    expect(queryKeys.search.songs('never gonna', 10)).toEqual([
      'search',
      'songs',
      'never gonna',
      10,
    ]);
    expect(queryKeys.search.artists('daft', 5)).toEqual([
      'search',
      'artists',
      'daft',
      5,
    ]);
    expect(queryKeys.search.albums('discovery')).toEqual([
      'search',
      'albums',
      'discovery',
      null,
    ]);
    expect(queryKeys.search.playlists('mix', 20)).toEqual([
      'search',
      'playlists',
      'mix',
      20,
    ]);
    expect(queryKeys.search.suggestions('  Daft   Punk ')).toEqual([
      'search',
      'suggestions',
      'daft punk',
    ]);
    expect(queryKeys.playlists.all()).toEqual(['playlists']);
    expect(queryKeys.playlists.saved()).toEqual(['playlists', 'saved']);
    expect(queryKeys.playlists.remote('  PLabc ')).toEqual([
      'playlists',
      'remote',
      'PLabc',
    ]);
    expect(queryKeys.liked()).toEqual(['liked']);
    expect(queryKeys.likedSongs()).toEqual(['liked', 'songs']);
    expect(queryKeys.history.all()).toEqual(['history']);
    expect(queryKeys.history.recent()).toEqual(['history', 'recent', null]);
    expect(queryKeys.history.recent(50)).toEqual(['history', 'recent', 50]);
    expect(queryKeys.stats.all()).toEqual(['stats']);
    expect(queryKeys.stats.summary()).toEqual(['stats', 'summary']);
    expect(queryKeys.stats.track(' song ')).toEqual(['stats', 'track', 'song']);
    expect(queryKeys.downloads.all()).toEqual(['downloads']);
    expect(queryKeys.downloads.list()).toEqual(['downloads', 'list']);
    expect(queryKeys.artwork.all()).toEqual(['artwork']);
    expect(queryKeys.artwork.byKey(' key ')).toEqual(['artwork', 'key']);
  });

  it('shares invalidation roots for grouped keys', () => {
    const likedRoot = queryKeys.liked();
    expect(queryKeys.likedSongs().slice(0, likedRoot.length)).toEqual([...likedRoot]);
    expect(queryKeys.search.songs('x').slice(0, 1)).toEqual([...queryKeys.search.all()]);
    expect(queryKeys.feed.home().slice(0, 1)).toEqual([...queryKeys.feed.all()]);
  });
});
