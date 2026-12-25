import { StatsRepository } from '@/db/repositories/stats.repository';

import { openTestDatabase, type TestDb } from '../../__tests__/sqliteTestDb';

describe('StatsRepository', () => {
  let testDb: TestDb;
  let repo: StatsRepository;

  beforeEach(async () => {
    testDb = await openTestDatabase();
    repo = new StatsRepository(testDb.db);
  });

  afterEach(() => {
    testDb.close();
  });

  it('records plays and skips with accumulated time', async () => {
    expect(await repo.findStats('a|b')).toBeNull();
    const first = await repo.recordPlay({
      trackKey: 'a|b',
      title: 'Song',
      artist: 'Artist',
      videoId: 'dQw4w9WgXcQ',
      artworkUrl: 'https://example.com/a.jpg',
      playedMs: 60_000,
      atMillis: 1000,
    });
    expect(first).toMatchObject({
      trackKey: 'a|b',
      title: 'Song',
      artist: 'Artist',
      totalPlayTimeMs: 60_000,
      playCount: 1,
      skipCount: 0,
      lastPlayedAtMillis: 1000,
    });

    const second = await repo.recordPlay({
      trackKey: 'a|b',
      title: '',
      artist: '',
      playedMs: 30_000,
      atMillis: 500,
    });
    expect(second).toMatchObject({
      title: 'Song',
      artist: 'Artist',
      videoId: 'dQw4w9WgXcQ',
      totalPlayTimeMs: 90_000,
      playCount: 2,
      lastPlayedAtMillis: 1000,
    });

    const skipped = await repo.recordPlay({
      trackKey: 'a|b',
      title: 'Song',
      artist: 'Artist',
      playedMs: -10,
      atMillis: 2000,
      skipped: true,
    });
    expect(skipped).toMatchObject({
      playCount: 2,
      skipCount: 1,
      totalPlayTimeMs: 90_000,
      lastPlayedAtMillis: 2000,
    });

    expect(await repo.findStats('a|b')).toEqual(skipped);
    expect(await repo.findStatsByTrackKeys(['a|b', 'missing'])).toEqual([skipped]);
    expect(await repo.findStatsByTrackKeys([])).toEqual([]);
  });

  it('upserts explicit stats and returns summaries and rankings', async () => {
    await repo.recordPlay({
      trackKey: 'a|b',
      title: 'Song A',
      artist: 'Artist',
      playedMs: 100_000,
      atMillis: 1000,
    });
    await repo.recordPlay({
      trackKey: 'c|d',
      title: 'Song C',
      artist: 'Artist',
      playedMs: 200_000,
      atMillis: 2000,
    });

    expect((await repo.mostPlayedSince(0, 1))[0]?.trackKey).toBe('c|d');
    expect(await repo.mostPlayedSince(5000, 10)).toEqual([]);
    expect(await repo.getAllSince(1500)).toHaveLength(1);
    expect(await repo.recentlyPlayed(1)).toHaveLength(1);
    expect(await repo.getAllStats()).toHaveLength(2);

    const summaries = await repo.getSummaries();
    expect(summaries).toHaveLength(2);
    expect(summaries[0]).not.toHaveProperty('skipCount');
    const since = await repo.getSummariesSince(1500);
    expect(since).toHaveLength(1);
    expect(since[0]?.trackKey).toBe('c|d');

    await repo.upsertStats({
      trackKey: 'e|f',
      title: 'Song E',
      artist: 'Artist',
      videoId: null,
      artworkUrl: null,
      totalPlayTimeMs: 5000,
      playCount: 1,
      skipCount: 0,
      lastPlayedAtMillis: 3000,
    });
    expect((await repo.findStats('e|f'))?.title).toBe('Song E');

    await repo.clearAll();
    expect(await repo.getAllStats()).toEqual([]);
  });
});
