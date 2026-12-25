import { InnerTubeClient } from '@/api/innertube.client';
import { UnavailableStreamResolver, type StreamResolver } from '@/audio/stream.resolver';
import { ArtworkCacheRepository } from '@/db/artwork-cache.repository';
import { DownloadsRepository } from '@/db/downloads.repository';
import { ExclusionsRepository } from '@/db/exclusions.repository';
import { FeedCache } from '@/db/feed.cache';
import { HistoryRepository } from '@/db/history.repository';
import { PlaylistRepository } from '@/db/playlist.repository';
import { PodcastProgressRepository } from '@/db/podcast-progress.repository';
import { RelatedGraphRepository } from '@/db/related-graph.repository';
import { getRheosonDatabase } from '@/db/rheoson.database';
import type { SqlDatabase } from '@/db/sql.database';
import { StatsRepository } from '@/db/stats.repository';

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

export function getDataServices(): DataServices {
  if (!sharedServices) {
    sharedServices = createDataServices();
  }
  return sharedServices;
}

export function resetDataServicesForTests(): void {
  sharedServices = null;
}
