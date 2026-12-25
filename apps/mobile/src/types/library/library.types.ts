/**
 * Local library models persisted by SQLite repositories.
 * Field names follow the Android Room entities so data ports stay predictable.
 */
export interface GeneratedTrack {
  name: string;
  artist: string;
  artworkUrl?: string | null;
  url: string;
  playcount?: number | null;
  album?: string | null;
  trackNumber?: number | null;
  discNumber?: number | null;
  albumArtist?: string | null;
  durationMs?: number | null;
  lrcUri?: string | null;
}

export interface StoredTrack {
  name?: string | null;
  artist?: string | null;
  url?: string | null;
  image?: string | null;
  album?: string | null;
  trackNumber?: number | null;
  discNumber?: number | null;
  albumArtist?: string | null;
  durationMs?: number | null;
  lrcUri?: string | null;
}

export interface SavedPlaylist {
  id: number;
  title: string;
  subtitle: string;
  mode: string;
  tracks: GeneratedTrack[];
  createdAtMillis: number;
  discoverSignature?: string | null;
  customCoverUri?: string | null;
  isPinned: boolean;
}

export interface ListeningHistoryEntry {
  eventId: string;
  trackKey: string;
  title: string;
  artist: string;
  album: string;
  listenedAtMillis: number;
  durationMs: number;
  source: string;
  sourceAccount: string;
}

export interface ListeningTrackSummary {
  trackKey: string;
  title: string;
  artist: string;
  album: string;
  playCount: number;
  totalPlayTimeMs: number;
  lastPlayedAtMillis: number;
}

export interface ListeningAlbumSummary {
  album: string;
  artist: string;
  playCount: number;
}

export interface SongPlayStats {
  trackKey: string;
  title: string;
  artist: string;
  videoId?: string | null;
  artworkUrl?: string | null;
  totalPlayTimeMs: number;
  playCount: number;
  skipCount: number;
  lastPlayedAtMillis: number;
}

export interface SongPlayStatsSummary {
  trackKey: string;
  title: string;
  artist: string;
  videoId?: string | null;
  artworkUrl?: string | null;
  totalPlayTimeMs: number;
  playCount: number;
  lastPlayedAtMillis: number;
}

export interface DownloadedTrack {
  id: number;
  trackKey: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl?: string | null;
  filePath: string;
  mediaStoreUri?: string | null;
  fileSizeBytes: number;
  formatBadge: string;
  durationMs: number;
  bitrateKbps?: number | null;
  isLossless: boolean;
  hasLyrics: boolean;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  lrcFilePath?: string | null;
  downloadedAtMillis: number;
}

export interface ArtworkCacheEntry {
  cacheKey: string;
  url: string;
  provider: string;
  timestampMillis: number;
}

export interface RecommendationExclusion {
  trackKey: string;
  excludedAtMillis: number;
  trackName: string;
  artistName: string;
}

export interface RelatedGraphEdge {
  sourceVideoId: string;
  relatedVideoId: string;
  title: string;
  artist: string;
  album?: string | null;
  artworkUrl?: string | null;
  durationSeconds?: number | null;
  seenCount: number;
  firstSeenAtMillis: number;
  lastSeenAtMillis: number;
}

export interface RelatedReferralStats {
  relatedVideoId: string;
  sourceCount: number;
  lastSeenAtMillis: number;
}

export interface PodcastProgress {
  videoId: string;
  showId?: string | null;
  positionMs: number;
  durationMs: number;
  completed: boolean;
  updatedAtMillis: number;
}
