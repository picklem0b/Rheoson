/**
 * Composition root for the mobile data layer.
 * Builds one InnerTube client, stream resolver, feed cache, and a lazy SQLite
 * repository bundle. Tests can inject fakes or an in-memory database.
 */
import { InnerTubeClient } from '@/api/innertube/innertube.client';
import { UnavailableStreamResolver, type StreamResolver } from '@/audio/resolver/stream.resolver';
import { ArtworkCacheRepository } from '@/db/repositories/artwork-cache.repository';
import { DownloadsRepository } from '@/db/repositories/downloads.repository';
import { ExclusionsRepository } from '@/db/repositories/exclusions.repository';
import { FeedCache } from '@/db/cache/feed.cache';
import { HistoryRepository } from '@/db/repositories/history.repository';
import { PlaylistRepository } from '@/db/repositories/playlist.repository';
import { PodcastProgressRepository } from '@/db/repositories/podcast-progress.repository';
import { RelatedGraphRepository } from '@/db/repositories/related-graph.repository';
import { getRheosonDatabase } from '@/db/client/rheoson.database';
import type { SqlDatabase } from '@/db/client/sql.database';
import { StatsRepository } from '@/db/repositories/stats.repository';

export interface Repositories {
  playlists: PlaylistRepository;
  history: HistoryRepository;
  stats: StatsRepository;
  downloads: DownloadsRepository;
  artworkCache: ArtworkCacheRepository;
  exclusions: ExclusionsRepository;
  relatedGraph: RelatedGraphRepository;
  podcastProgress: PodcastProgressRepository;
}

export interface DataServices {
  innerTube: InnerTubeClient;
  streamResolver: StreamResolver;
  feedCache: FeedCache;
  repositories: () => Promise<Repositories>;
}

export interface DataServicesDependencies {
  innerTube?: InnerTubeClient;
  streamResolver?: StreamResolver;
  feedCache?: FeedCache;
  openDatabase?: () => Promise<SqlDatabase>;
}

/** Creates every repository against one SQL connection. */
function createRepositories(db: SqlDatabase): Repositories {
  return {
    playlists: new PlaylistRepository(db),
    history: new HistoryRepository(db),
    stats: new StatsRepository(db),
    downloads: new DownloadsRepository(db),
    artworkCache: new ArtworkCacheRepository(db),
    exclusions: new ExclusionsRepository(db),
    relatedGraph: new RelatedGraphRepository(db),
    podcastProgress: new PodcastProgressRepository(db),
  };
}

/** Builds a services container; repositories open SQLite on first use and retry after a failed open. */
export function createDataServices(dependencies: DataServicesDependencies = {}): DataServices {
  const innerTube = dependencies.innerTube ?? new InnerTubeClient();
  const streamResolver = dependencies.streamResolver ?? new UnavailableStreamResolver();
  const feedCache = dependencies.feedCache ?? new FeedCache();
  const openDatabase = dependencies.openDatabase ?? getRheosonDatabase;
  let repositoriesPromise: Promise<Repositories> | null = null;

  const repositories = (): Promise<Repositories> => {
    if (!repositoriesPromise) {
      repositoriesPromise = openDatabase()
        .then(createRepositories)
        .catch((error: unknown) => {
          repositoriesPromise = null;
          throw error;
        });
    }
    return repositoriesPromise;
  };

  return {
    innerTube,
    streamResolver,
    feedCache,
    repositories,
  };
}

let sharedServices: DataServices | null = null;

/** Returns the shared process-wide services container. */
export function getDataServices(): DataServices {
  if (!sharedServices) {
    sharedServices = createDataServices();
  }
  return sharedServices;
}

/** Clears the shared singleton so tests can build isolated services. */
export function resetDataServicesForTests(): void {
  sharedServices = null;
}
