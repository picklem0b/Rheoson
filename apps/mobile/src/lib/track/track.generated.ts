/**
 * Converts YouTube Music search results into stored library tracks and gives
 * queue rows a stable identity.
 */
import type { GeneratedTrack } from '@/types/library/library.types';
import type { YouTubeMusicTrack } from '@/types/music/music.types';

import { generatedTrackKey, youtubeVideoIdFromTrack } from './track.identity';

/** Builds a queue/liked track from a search result, keeping the video ID in the URL. */
export function generatedTrackFromSearch(track: YouTubeMusicTrack): GeneratedTrack {
  return {
    name: track.title,
    artist: track.artist,
    artworkUrl: track.artworkUrl ?? null,
    url: track.videoId
      ? `https://music.youtube.com/watch?v=${track.videoId}`
      : '',
    album: track.album ?? null,
    durationMs:
      track.durationSeconds != null && track.durationSeconds > 0
        ? track.durationSeconds * 1000
        : null,
  };
}

/** Stable queue key: video ID first, then URL, then normalized title and artist. */
export function queueTrackId(
  track: Pick<GeneratedTrack, 'name' | 'artist' | 'url'>,
): string {
  return (
    youtubeVideoIdFromTrack({ url: track.url ?? '' }) ??
    (track.url?.trim() || generatedTrackKey(track))
  );
}

/** Converts stored milliseconds to whole seconds for TrackRow. */
export function trackDurationSeconds(
  track: Pick<GeneratedTrack, 'durationMs'>,
): number | null {
  return track.durationMs && track.durationMs > 0
    ? Math.round(track.durationMs / 1000)
    : null;
}
