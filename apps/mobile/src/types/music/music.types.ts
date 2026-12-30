/**
 * Shared models for InnerTube content, home feed pages, and resolved audio
 * streams. These types stay free of React Native imports so tests and the
 * native resolver can use them.
 */
export interface YouTubeMusicTrack {
  videoId: string;
  title: string;
  artist: string;
  album?: string | null;
  artworkUrl?: string | null;
  durationSeconds?: number | null;
  albumBrowseId?: string | null;
}

export type YouTubeMusicEntityKind = 'artist' | 'album';

export interface YouTubeMusicEntity {
  kind: YouTubeMusicEntityKind;
  name: string;
  artist?: string | null;
  subtitle?: string | null;
  browseId: string;
  playlistId?: string | null;
  artworkUrl?: string | null;
}

export interface YouTubePlaylistSummary {
  id: string;
  title: string;
  author?: string | null;
  trackCountText?: string | null;
  artworkUrl?: string | null;
}

export interface YouTubePlaylistResult {
  id: string;
  title: string;
  author?: string | null;
  artworkUrl?: string | null;
  trackCount: number;
  tracks: YouTubeMusicTrack[];
  isComplete: boolean;
}

export interface HomeChip {
  title: string;
  params?: string | null;
  browseId?: string | null;
}

export interface HomePlayAllButton {
  text?: string | null;
  watchVideoId?: string | null;
}

export interface HomeCardData {
  isTwoRow: boolean;
  browseId?: string | null;
  pageType?: string | null;
  firstSubtitleBrowseId?: string | null;
  firstSubtitlePageType?: string | null;
  watchVideoId?: string | null;
  viewsText?: string | null;
  playsText?: string | null;
  largeArtworkUrl?: string | null;
}

export interface HomeShelfItemBase {
  aspectRatio?: string | null;
  itemType?: string | null;
  caption?: string | null;
  cardData?: HomeCardData | null;
}

export interface HomeTrackItem extends HomeShelfItemBase {
  kind: 'track';
  track: YouTubeMusicTrack;
}

export interface HomePlaylistItem extends HomeShelfItemBase {
  kind: 'playlist';
  playlist: YouTubePlaylistSummary;
  collageArtworkUrls: string[];
  previewSongs: YouTubeMusicTrack[];
}

export interface HomePodcastEpisodeItem extends HomeShelfItemBase {
  kind: 'podcastEpisode';
  videoId: string;
  title: string;
  showName?: string | null;
  showBrowseId?: string | null;
  subtitle?: string | null;
  durationText?: string | null;
  progressFraction?: number | null;
  artworkUrl?: string | null;
  thumbnailUrls: string[];
}

export interface HomePodcastShowItem extends HomeShelfItemBase {
  kind: 'podcastShow';
  browseId: string;
  title: string;
  author?: string | null;
  artworkUrl?: string | null;
}

export type HomeShelfItem =
  | HomeTrackItem
  | HomePlaylistItem
  | HomePodcastEpisodeItem
  | HomePodcastShowItem;

export interface HomeShelf {
  title: string;
  subtitle?: string | null;
  items: HomeShelfItem[];
  strapline?: string | null;
  moreBrowseId?: string | null;
  playAllButton?: HomePlayAllButton | null;
  sourceItemCount?: number | null;
}

export interface HomePage {
  shelves: HomeShelf[];
  chips: HomeChip[];
  continuationToken?: string | null;
  backgroundUrl?: string | null;
}

export interface AudioStream {
  videoId: string;
  url: string;
  itag?: number | null;
  mimeType?: string | null;
  codec?: string | null;
  bitrate: number;
  sampleRateHz?: number | null;
  durationMs?: number | null;
  contentLength?: number | null;
  isAdaptive: boolean;
  clientProfile: string;
  authScope: string;
  requestHeaders: Record<string, string>;
  expiresAtEpochMs?: number | null;
  userAgent: string;
  isDrc: boolean;
}

export interface StreamResolveOptions {
  maxBitrateBps?: number | null;
}

export const DEFAULT_STREAM_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0';

/** Cache key that changes when URL auth scope or expiry changes, forcing a fresh stream. */
export function audioStreamMediaCacheKey(stream: AudioStream): string {
  return `youtube:${stream.videoId}:${stream.clientProfile}:${stream.itag ?? -1}:${stream.authScope}:${stream.expiresAtEpochMs ?? 0}`;
}

/** Checks that a stream is audio-only, HLS-free, and within the optional bitrate cap. */
export function audioStreamMeetsBitrateLimit(
  stream: AudioStream,
  maxBitrateBps?: number | null,
): boolean {
  if (maxBitrateBps == null) {
    return true;
  }
  const path = stream.url.split('?')[0] ?? stream.url;
  return (
    stream.bitrate > 0 &&
    stream.bitrate <= maxBitrateBps &&
    (stream.mimeType?.toLowerCase().startsWith('audio/') ?? false) &&
    stream.codec?.toLowerCase() !== 'hls' &&
    !path.toLowerCase().endsWith('.m3u8')
  );
}
