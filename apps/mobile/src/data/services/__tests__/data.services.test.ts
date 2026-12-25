import { UnavailableStreamResolver } from '@/audio/resolver/stream.resolver';
import { InnerTubeClient } from '@/api/innertube/innertube.client';
import { ArtworkCacheRepository } from '@/db/repositories/artwork-cache.repository';
import { DownloadsRepository } from '@/db/repositories/downloads.repository';
import { ExclusionsRepository } from '@/db/repositories/exclusions.repository';
import { FeedCache } from '@/db/cache/feed.cache';
import { HistoryRepository } from '@/db/repositories/history.repository';
import { PlaylistRepository } from '@/db/repositories/playlist.repository';
import { PodcastProgressRepository } from '@/db/repositories/podcast-progress.repository';
import { RelatedGraphRepository } from '@/db/repositories/related-graph.repository';
import type { SqlDatabase } from '@/db/client/sql.database';
import { StatsRepository } from '@/db/repositories/stats.repository';
import {
  createDataServices,
  getDataServices,
  resetDataServicesForTests,
} from '@/data/services/data.services';

import { openTestDatabase } from '@/db/__tests__/sqliteTestDb';
import { createMemoryKeyValueStore } from '@/db/__tests__/memoryKvStore';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => true),
  },
}));

describe('data services container', () => {
  it('creates defaults lazily', () => {
    const services = createDataServices();
    expect(services.innerTube).toBeInstanceOf(InnerTubeClient);
    expect(services.streamResolver).toBeInstanceOf(UnavailableStreamResolver);
    expect(services.feedCache).toBeInstanceOf(FeedCache);
    expect(typeof services.repositories).toBe('function');
  });

  it('opens the database once and exposes every repository', async () => {
    const testDb = await openTestDatabase();
    const openDatabase = jest.fn(async () => testDb.db);
    const services = createDataServices({ openDatabase });
    try {
      const first = await services.repositories();
      const second = await services.repositories();
      expect(second).toBe(first);
      expect(openDatabase).toHaveBeenCalledTimes(1);
      expect(first.playlists).toBeInstanceOf(PlaylistRepository);
      expect(first.history).toBeInstanceOf(HistoryRepository);
      expect(first.stats).toBeInstanceOf(StatsRepository);
      expect(first.downloads).toBeInstanceOf(DownloadsRepository);
      expect(first.artworkCache).toBeInstanceOf(ArtworkCacheRepository);
      expect(first.exclusions).toBeInstanceOf(ExclusionsRepository);
      expect(first.relatedGraph).toBeInstanceOf(RelatedGraphRepository);
      expect(first.podcastProgress).toBeInstanceOf(PodcastProgressRepository);
      await expect(first.playlists.getLikedSongs()).resolves.toBeNull();
    } finally {
      testDb.close();
    }
  });

  it('retries opening the database after a failure', async () => {
    const testDb = await openTestDatabase();
    const openDatabase = jest
      .fn<Promise<SqlDatabase>, []>()
      .mockRejectedValueOnce(new Error('database locked'))
      .mockResolvedValueOnce(testDb.db);
    const services = createDataServices({ openDatabase });
    try {
      await expect(services.repositories()).rejects.toThrow('database locked');
      const repositories = await services.repositories();
      expect(repositories.playlists).toBeInstanceOf(PlaylistRepository);
      expect(openDatabase).toHaveBeenCalledTimes(2);
    } finally {
      testDb.close();
    }
  });

  it('accepts injected dependencies', async () => {
    const testDb = await openTestDatabase();
    const storage = createMemoryKeyValueStore();
    const feedCache = new FeedCache(storage, () => 99);
    const streamResolver = new UnavailableStreamResolver();
    const innerTube = new InnerTubeClient();
    const openDatabase = jest.fn(async () => testDb.db);
    const services = createDataServices({
      innerTube,
      streamResolver,
      feedCache,
      openDatabase,
    });
    try {
      expect(services.innerTube).toBe(innerTube);
      expect(services.streamResolver).toBe(streamResolver);
      expect(services.feedCache).toBe(feedCache);
      expect(openDatabase).not.toHaveBeenCalled();
      await services.repositories();
      expect(openDatabase).toHaveBeenCalledTimes(1);
    } finally {
      testDb.close();
    }
  });

  it('shares one default instance until reset', () => {
    resetDataServicesForTests();
    const first = getDataServices();
    expect(getDataServices()).toBe(first);
    resetDataServicesForTests();
    const second = getDataServices();
    expect(second).not.toBe(first);
    resetDataServicesForTests();
  });
});
