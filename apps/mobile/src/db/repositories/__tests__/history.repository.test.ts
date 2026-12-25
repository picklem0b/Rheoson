import {
  SAME_PLAY_WINDOW_MS,
  HistoryRepository,
  historyTrackKey,
  listeningEventId,
  scrobbleListen,
} from '@/db/repositories/history.repository';

import { openTestDatabase, type TestDb } from '../../__tests__/sqliteTestDb';

describe('HistoryRepository', () => {
  let testDb: TestDb;
  let repo: HistoryRepository;

  beforeEach(async () => {
    testDb = await openTestDatabase();
    repo = new HistoryRepository(testDb.db);
  });

  afterEach(() => {
    testDb.close();
  });

  it('builds listening keys, event IDs, and scrobble rows', () => {
    expect(historyTrackKey('Song - Topic', 'Artist - Topic')).toBe('song - topic|artist');
    expect(listeningEventId('lastfm', 'me', 1000, 'k')).toBe(
      listeningEventId('lastfm', 'me', 1000, 'k'),
    );
    expect(listeningEventId('lastfm', 'me', 1000, 'k')).toHaveLength(64);
    expect(
      scrobbleListen({
        source: 'lastfm',
        account: 'me',
        title: 'Song',
        artist: 'Artist',
        album: 'Album',
        listenedAtMillis: 1000,
        durationMs: -5,
      }),
    ).toMatchObject({
      trackKey: 'song|artist',
      durationMs: 0,
      sourceAccount: 'me',
    });
    expect(
      scrobbleListen({
        source: 'lastfm',
        account: 'me',
        title: 'Song',
        artist: 'Artist',
        album: 'Album',
        listenedAtMillis: 1000,
        durationMs: 200000,
      }).durationMs,
    ).toBe(200000);
  });

  it('inserts listens and ignores duplicate event IDs', async () => {
    const listen = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Song',
      artist: 'Artist',
      album: 'Album',
      listenedAtMillis: 10_000,
      durationMs: 200_000,
    });
    expect(await repo.insertListens([listen, listen])).toBe(1);
    expect(await repo.insertListens([])).toBe(0);
    const all = await repo.getAll();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ title: 'Song', album: 'Album', durationMs: 200_000 });
  });

  it('imports new listens with same-play absorption across sources', async () => {
    const base = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Song',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 100_000,
      durationMs: 180_000,
    });
    expect(await repo.insertNewListens([base])).toBe(1);

    const duplicateSameSource = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Song',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 100_000,
      durationMs: 180_000,
    });
    expect(await repo.insertNewListens([duplicateSameSource])).toBe(0);

    const scrobbledTwin = scrobbleListen({
      source: 'lastfm',
      account: 'me',
      title: 'Song',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 100_000 + SAME_PLAY_WINDOW_MS,
      durationMs: 180_000,
    });
    const secondScrobble = scrobbleListen({
      source: 'lastfm',
      account: 'me',
      title: 'Song',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 100_000 + SAME_PLAY_WINDOW_MS + 1,
      durationMs: 180_000,
    });
    expect(await repo.insertNewListens([scrobbledTwin, secondScrobble])).toBe(1);

    const repeatPlay = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Song',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 600_000,
      durationMs: 180_000,
    });
    const invalid = scrobbleListen({
      source: 'local',
      account: '',
      title: '   ',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 600_000,
    });
    const zeroTime = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Valid',
      artist: 'Artist',
      album: '',
      listenedAtMillis: 0,
    });
    expect(await repo.insertNewListens([repeatPlay, invalid, zeroTime])).toBe(1);
    expect(await repo.insertNewListens([])).toBe(0);
  });

  it('queries ranges, track keys, and timelines', async () => {
    const rows = [
      scrobbleListen({
        source: 'local',
        account: '',
        title: 'Song One',
        artist: 'Artist',
        album: 'Album A',
        listenedAtMillis: 1_000_000,
        durationMs: 100_000,
      }),
      scrobbleListen({
        source: 'local',
        account: '',
        title: 'Song One',
        artist: 'Artist',
        album: 'Album A',
        listenedAtMillis: 1_000_500,
        durationMs: 100_000,
      }),
      scrobbleListen({
        source: 'lastfm',
        account: 'me',
        title: 'Song Two',
        artist: 'Artist',
        album: 'Album B',
        listenedAtMillis: 2_000_000,
        durationMs: 200_000,
      }),
    ];
    await repo.insertListens(rows);

    expect((await repo.getInRange(1_000_000, 2_000_000)).map((row) => row.title)).toEqual([
      'Song One',
      'Song One',
    ]);
    expect(await repo.getRecent(1)).toHaveLength(1);
    expect((await repo.getRecent(5))[0]?.title).toBe('Song Two');
    expect(await repo.getAllTrackKeys()).toHaveLength(2);
    expect(await repo.findByTrackKeys(['song one|artist'])).toHaveLength(2);
    expect(await repo.findByTrackKeys(['song two|artist'])).toHaveLength(1);
    expect(await repo.findByTrackKeys([])).toEqual([]);

    const timeline = await repo.getTimelineEvents();
    expect(timeline).toHaveLength(2);
    expect(timeline[0]?.title).toBe('Song Two');
    expect((await repo.getTimelineEvents(0, 'lastfm')).map((row) => row.title)).toEqual([
      'Song Two',
    ]);
    expect((await repo.getTimelineEvents(1_500_000)).map((row) => row.title)).toEqual([
      'Song Two',
    ]);
  });

  it('computes totals, track summaries, and album summaries', async () => {
    const rows = [
      scrobbleListen({
        source: 'local',
        account: '',
        title: 'Song One',
        artist: 'Artist A',
        album: 'Album A',
        listenedAtMillis: 1_000_000,
        durationMs: 0,
      }),
      scrobbleListen({
        source: 'local',
        account: '',
        title: 'Song One',
        artist: 'Artist A',
        album: 'Album A',
        listenedAtMillis: 1_000_000,
        durationMs: 0,
      }),
      scrobbleListen({
        source: 'lastfm',
        account: 'me',
        title: 'Song Two',
        artist: 'Artist B',
        album: 'Album B',
        listenedAtMillis: 2_000_000,
        durationMs: 300_000,
      }),
      scrobbleListen({
        source: 'lastfm',
        account: 'me',
        title: 'Song Two',
        artist: 'Artist B',
        album: 'Album B',
        listenedAtMillis: 3_000_000,
        durationMs: 300_000,
      }),
    ];
    // Give the first song a later known duration to exercise the fallback join.
    const known = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Song One',
      artist: 'Artist A',
      album: 'Album A',
      listenedAtMillis: 4_000_000,
      durationMs: 150_000,
    });
    const mystery = scrobbleListen({
      source: 'local',
      account: '',
      title: 'Mystery',
      artist: 'Unknown',
      album: '',
      listenedAtMillis: 5_000_000,
      durationMs: 0,
    });
    await repo.insertListens([...rows, known, mystery]);

    expect(await repo.getListeningTimeMs()).toBe(1_110_000);

    const summaries = await repo.getTrackSummaries();
    const songOne = summaries.find((row) => row.title === 'Song One');
    expect(songOne).toMatchObject({
      playCount: 2,
      totalPlayTimeMs: 150_000,
    });
    const since = await repo.getTrackSummariesSince(2_500_000);
    expect(since).toHaveLength(3);
    const fromLastfm = await repo.getTrackSummariesForSource('lastfm');
    expect(fromLastfm).toHaveLength(1);
    expect(fromLastfm[0]?.playCount).toBe(2);

    const albums = await repo.getAlbumSummaries();
    expect(albums).toHaveLength(2);
    const lastfmAlbums = await repo.getAlbumSummariesForSource('lastfm');
    expect(lastfmAlbums).toEqual([{ album: 'Album B', artist: 'Artist B', playCount: 2 }]);
    expect(await repo.getRecentForSource('lastfm', 1)).toHaveLength(1);
    expect(await repo.importedCount()).toBe(0);

    await repo.clearAll();
    expect(await repo.getAll()).toEqual([]);
  });

  it('treats empty listening history as zero time and zero imported listens', async () => {
    expect(await repo.getListeningTimeMs()).toBe(0);
    expect(await repo.importedCount()).toBe(0);
    expect(await repo.getTimelineEvents()).toEqual([]);
  });
});
