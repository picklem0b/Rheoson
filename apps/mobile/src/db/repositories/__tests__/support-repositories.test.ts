import { ArtworkCacheRepository } from '@/db/repositories/artwork-cache.repository';
import { DownloadsRepository } from '@/db/repositories/downloads.repository';
import { ExclusionsRepository } from '@/db/repositories/exclusions.repository';
import { PodcastProgressRepository } from '@/db/repositories/podcast-progress.repository';
import { RelatedGraphRepository } from '@/db/repositories/related-graph.repository';
import type { DownloadedTrack } from '@/types/library/library.types';

import { openTestDatabase, type TestDb } from '../../__tests__/sqliteTestDb';

function download(overrides: Partial<DownloadedTrack> = {}): DownloadedTrack {
  return {
    id: 0,
    trackKey: 'artist_song',
    title: 'Song',
    artist: 'Artist',
    album: 'Album',
    artworkUrl: 'https://example.com/a.jpg',
    filePath: '/music/song.m4a',
    mediaStoreUri: null,
    fileSizeBytes: 1024,
    formatBadge: 'AUDIO',
    durationMs: 210000,
    bitrateKbps: 128,
    isLossless: false,
    hasLyrics: false,
    syncedLyrics: null,
    plainLyrics: null,
    lrcFilePath: null,
    downloadedAtMillis: 5000,
    ...overrides,
  };
}

describe('support repositories', () => {
  let testDb: TestDb;

  beforeEach(async () => {
    testDb = await openTestDatabase();
  });

  afterEach(() => {
    testDb.close();
  });

  it('stores, lists, finds, and removes downloads', async () => {
    const repo = new DownloadsRepository(testDb.db);
    const firstId = await repo.insertDownload(
      download({ syncedLyrics: '[00:00] line', hasLyrics: true }),
    );
    expect(firstId).toBeGreaterThan(0);
    expect(await repo.downloadCount()).toBe(1);

    const stored = await repo.findById(firstId);
    expect(stored).toMatchObject({
      id: firstId,
      trackKey: 'artist_song',
      title: 'Song',
      syncedLyrics: '[00:00] line',
      hasLyrics: true,
      isLossless: false,
    });

    const secondId = await repo.insertDownload(
      download({
        trackKey: 'artist_two',
        title: 'Two',
        downloadedAtMillis: 9000,
        fileSizeBytes: 2048,
        isLossless: true,
        id: 0,
      }),
    );
    const headers = await repo.listDownloadHeaders();
    expect(headers.map((item) => item.title)).toEqual(['Two', 'Song']);
    expect(headers[0]?.syncedLyrics).toBeNull();

    expect((await repo.findByTitleAndArtist('song', 'artist'))?.id).toBe(firstId);
    expect(await repo.findByTitleAndArtist('missing', 'artist')).toBeNull();
    expect((await repo.findByTrackKey('artist_two'))?.id).toBe(secondId);
    expect(await repo.findByTrackKey('missing')).toBeNull();
    expect(await repo.downloadTrackKeys()).toHaveLength(2);
    expect(await repo.totalDownloadBytes()).toBe(3072);

    // Replacing the same trackKey swaps the row instead of duplicating.
    const replacedId = await repo.insertDownload(
      download({ title: 'Song', filePath: '/music/new.m4a', fileSizeBytes: 4096 }),
    );
    expect(await repo.downloadCount()).toBe(2);
    expect(replacedId).not.toBe(firstId);
    expect((await repo.findByTrackKey('artist_song'))?.filePath).toBe('/music/new.m4a');

    // Updating by explicit id overwrites the row.
    await repo.insertDownload(download({ id: replacedId, title: 'Song Updated' }));
    expect((await repo.findById(replacedId))?.title).toBe('Song Updated');

    await repo.deleteDownload(replacedId);
    expect(await repo.downloadCount()).toBe(1);
    await repo.clearDownloads();
    expect(await repo.downloadCount()).toBe(0);
    expect(await repo.totalDownloadBytes()).toBe(0);
  });

  it('caches artwork with trimming and expiry', async () => {
    const repo = new ArtworkCacheRepository(testDb.db);
    await repo.upsertArtwork({
      cacheKey: 't:one|a',
      url: 'https://example.com/1.jpg',
      provider: 'itunes',
      timestampMillis: 1000,
    });
    await repo.upsertArtwork({
      cacheKey: 't:two|a',
      url: 'https://example.com/2.jpg',
      provider: 'itunes',
      timestampMillis: 2000,
    });
    await repo.upsertArtwork({
      cacheKey: 't:one|a',
      url: '',
      provider: 'none',
      timestampMillis: 3000,
    });

    expect(await repo.getArtwork('t:one|a')).toEqual({
      cacheKey: 't:one|a',
      url: '',
      provider: 'none',
      timestampMillis: 3000,
    });
    expect(await repo.getArtwork('missing')).toBeNull();
    expect((await repo.newestArtwork(1))[0]?.cacheKey).toBe('t:one|a');

    await repo.deleteArtworkOlderThan(2500);
    expect(await repo.getArtwork('t:two|a')).toBeNull();
    expect(await repo.getArtwork('t:one|a')).not.toBeNull();

    await repo.upsertArtwork({
      cacheKey: 't:three|a',
      url: 'https://example.com/3.jpg',
      provider: 'itunes',
      timestampMillis: 4000,
    });
    await repo.trimArtworkToNewest(1);
    expect(await repo.getArtwork('t:one|a')).toBeNull();
    expect(await repo.getArtwork('t:three|a')).not.toBeNull();
  });

  it('stores recommendation exclusions', async () => {
    const repo = new ExclusionsRepository(testDb.db);
    await repo.upsertExclusions([
      { trackKey: 'a|b', excludedAtMillis: 1000, trackName: 'A', artistName: 'B' },
      { trackKey: 'c|d', excludedAtMillis: 2000, trackName: 'C', artistName: 'D' },
    ]);
    await repo.upsertExclusion({
      trackKey: 'a|b',
      excludedAtMillis: 3000,
      trackName: 'A2',
      artistName: 'B2',
    });
    expect(await repo.countExclusions()).toBe(2);
    const exclusions = await repo.getExclusions();
    expect(exclusions[0]).toMatchObject({ trackKey: 'a|b', trackName: 'A2' });

    await repo.deleteExclusion('a|b');
    expect(await repo.countExclusions()).toBe(1);
    await repo.clearExclusions();
    expect(await repo.getExclusions()).toEqual([]);
  });

  it('stores the related graph and computes referral stats', async () => {
    const repo = new RelatedGraphRepository(testDb.db);
    const edge = {
      sourceVideoId: 'source1',
      relatedVideoId: 'relatedA',
      title: 'Related A',
      artist: 'Artist',
      album: null,
      artworkUrl: null,
      durationSeconds: 200,
      seenCount: 1,
      firstSeenAtMillis: 1000,
      lastSeenAtMillis: 1000,
    };
    await repo.upsertEdges([
      edge,
      { ...edge, sourceVideoId: 'source2', lastSeenAtMillis: 2000 },
      { ...edge, relatedVideoId: 'relatedB', sourceVideoId: 'source1', seenCount: 2 },
    ]);
    expect(await repo.countEdges()).toBe(3);
    expect(await repo.lastSeenFor('source1')).toBe(1000);
    expect(await repo.lastSeenFor('unknown')).toBeNull();

    const edges = await repo.edgesFor('source1', 10);
    expect(edges).toHaveLength(2);
    expect(edges[0]?.relatedVideoId).toBe('relatedB');

    const stats = await repo.referralStats(['relatedA', 'relatedB']);
    expect(stats.find((item) => item.relatedVideoId === 'relatedA')).toMatchObject({
      sourceCount: 2,
      lastSeenAtMillis: 2000,
    });
    expect(await repo.referralStats([])).toEqual([]);
    expect((await repo.topReferred(1))[0]?.relatedVideoId).toBe('relatedA');
    expect(await repo.snapshotsFor(['relatedB'])).toHaveLength(1);
    expect(await repo.snapshotsFor([])).toEqual([]);

    // Upserting an existing edge replaces its snapshot.
    await repo.upsertEdges([{ ...edge, title: 'Updated', seenCount: 5, lastSeenAtMillis: 3000 }]);
    expect((await repo.edgesFor('source1', 1))[1 - 1]?.title).toBe('Updated');

    await repo.pruneEdgesOlderThan(2500);
    expect(await repo.countEdges()).toBe(1);
    await repo.trimEdgesToCap(0);
    expect(await repo.countEdges()).toBe(0);
  });

  it('stores podcast progress', async () => {
    const repo = new PodcastProgressRepository(testDb.db);
    expect(await repo.getPodcastProgress('video1')).toBeNull();
    await repo.upsertPodcastProgress({
      videoId: 'video1',
      showId: 'show1',
      positionMs: 1000,
      durationMs: 10_000,
      completed: false,
      updatedAtMillis: 100,
    });
    await repo.upsertPodcastProgress({
      videoId: 'video2',
      showId: 'show1',
      positionMs: 2000,
      durationMs: 10_000,
      completed: false,
      updatedAtMillis: 200,
    });
    await repo.upsertPodcastProgress({
      videoId: 'video3',
      showId: 'show1',
      positionMs: 3000,
      durationMs: 10_000,
      completed: true,
      updatedAtMillis: 300,
    });

    expect((await repo.getPodcastProgress('video1'))?.positionMs).toBe(1000);
    expect(await repo.listPodcastProgressForShow('show1')).toHaveLength(3);
    expect((await repo.latestIncompletePodcastForShow('show1', 500))?.videoId).toBe('video2');
    expect(await repo.latestIncompletePodcastForShow('show1', 5000)).toBeNull();

    await repo.upsertPodcastProgress({
      videoId: 'video1',
      showId: 'show1',
      positionMs: 4000,
      durationMs: 10_000,
      completed: false,
      updatedAtMillis: 400,
    });
    expect((await repo.getPodcastProgress('video1'))?.positionMs).toBe(4000);

    await repo.clearPodcastProgress();
    expect(await repo.listPodcastProgressForShow('show1')).toEqual([]);
  });
});
