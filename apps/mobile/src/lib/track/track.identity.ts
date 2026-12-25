/**
 * Track identity helpers shared by likes, playlists, history, and downloads.
 * A track matches another by YouTube video ID first, then by normalized
 * title and artist text, so downloaded and remote copies stay in sync.
 */
import type { GeneratedTrack, StoredTrack } from '@/types/library/library.types';

import { normalizeTrackText } from './track.text';

function isVideoId(value: string): boolean {
  return /^[A-Za-z0-9_-]{11}$/.test(value);
}

/** Extracts an 11-character YouTube ID from raw IDs, youtu.be, watch, embed, shorts, or live URLs. */
export function parseYouTubeVideoId(url: string): string | null {
  const value = url.trim();
  if (isVideoId(value)) {
    return value;
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'youtu.be') {
    const segment = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    return isVideoId(segment) ? segment : null;
  }
  if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const fromQuery = parsed.searchParams.get('v');
    if (fromQuery && isVideoId(fromQuery)) {
      return fromQuery;
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (
      segments[0] === 'embed' ||
      segments[0] === 'shorts' ||
      segments[0] === 'live'
    ) {
      const segment = segments[1] ?? '';
      return isVideoId(segment) ? segment : null;
    }
  }
  return null;
}

export function youtubeVideoIdFromTrack(track: Pick<GeneratedTrack, 'url'>): string | null {
  if (!track.url) {
    return null;
  }
  return parseYouTubeVideoId(track.url);
}

export function isLocalAudioPath(url: string | null | undefined): boolean {
  return (
    typeof url === 'string' &&
    (url.startsWith('/') || url.startsWith('content://') || url.startsWith('file://'))
  );
}

export function isLocalFile(track: Pick<GeneratedTrack, 'url'>): boolean {
  return isLocalAudioPath(track.url);
}

/** Stable lowercase key from normalized title and artist, used for generated tracks without a video ID. */
export function generatedTrackKey(track: Pick<GeneratedTrack, 'name' | 'artist'>): string {
  return `${normalizeTrackText(track.name)}|${normalizeTrackText(track.artist)}`.toLowerCase();
}

/** Matches two tracks by video ID, then by normalized text or exact case-insensitive name and artist. */
export function sameSongAs(left: GeneratedTrack, right: GeneratedTrack): boolean {
  const leftId = youtubeVideoIdFromTrack(left);
  const rightId = youtubeVideoIdFromTrack(right);
  if (leftId && leftId === rightId) {
    return true;
  }
  if (!left.name.trim() && !right.name.trim()) {
    return false;
  }
  if (generatedTrackKey(left) === generatedTrackKey(right)) {
    return true;
  }
  return (
    left.name.trim().toLowerCase() === right.name.trim().toLowerCase() &&
    left.artist.trim().toLowerCase() === right.artist.trim().toLowerCase()
  );
}

/** Removes duplicate tracks while keeping the first occurrence in list order. */
export function distinctSongs(tracks: GeneratedTrack[]): GeneratedTrack[] {
  if (tracks.length < 2) {
    return tracks.slice();
  }
  const out: GeneratedTrack[] = [];
  const videoIds = new Set<string>();
  const keys = new Set<string>();
  const namePairs = new Set<string>();
  for (const track of tracks) {
    const videoId = youtubeVideoIdFromTrack(track);
    if (videoId && videoIds.has(videoId)) {
      continue;
    }
    const named = track.name.trim().length > 0;
    const namePair = `${track.name.trim().toLowerCase()}\u0000${track.artist.trim().toLowerCase()}`;
    const key = generatedTrackKey(track);
    if (named && (keys.has(key) || namePairs.has(namePair))) {
      continue;
    }
    out.push(track);
    if (videoId) {
      videoIds.add(videoId);
    }
    if (named) {
      keys.add(key);
      namePairs.add(namePair);
    }
  }
  return out;
}

export function makeDownloadKey(title: string, artist: string): string {
  return `${artist.trim().toLowerCase()}_${title.trim().toLowerCase()}`;
}

export function toStoredTrack(track: GeneratedTrack): StoredTrack {
  return {
    name: track.name,
    artist: track.artist,
    url: track.url,
    image: track.artworkUrl ?? null,
    album: track.album ?? null,
    trackNumber: track.trackNumber ?? null,
    discNumber: track.discNumber ?? null,
    albumArtist: track.albumArtist ?? null,
    durationMs: track.durationMs ?? null,
    lrcUri: track.lrcUri ?? null,
  };
}

export function fromStoredTrack(track: StoredTrack): GeneratedTrack {
  return {
    name: track.name ?? '',
    artist: track.artist ?? '',
    artworkUrl: track.image ?? null,
    url: track.url ?? '',
    album: track.album ?? null,
    trackNumber: track.trackNumber ?? null,
    discNumber: track.discNumber ?? null,
    albumArtist: track.albumArtist ?? null,
    durationMs: track.durationMs ?? null,
    lrcUri: track.lrcUri ?? null,
  };
}

/** Decodes stored playlist JSON defensively; bad rows are skipped, never thrown. */
export function decodeStoredTracks(json: string): GeneratedTrack[] {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) {
    return [];
  }
  const tracks: GeneratedTrack[] = [];
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const record = item as Record<string, unknown>;
    const name = typeof record.name === 'string' ? record.name : '';
    const artist = typeof record.artist === 'string' ? record.artist : '';
    const url = typeof record.url === 'string' ? record.url : '';
    tracks.push({
      name,
      artist,
      url,
      artworkUrl: typeof record.image === 'string' ? record.image : null,
      album: typeof record.album === 'string' ? record.album : null,
      trackNumber: typeof record.trackNumber === 'number' ? record.trackNumber : null,
      discNumber: typeof record.discNumber === 'number' ? record.discNumber : null,
      albumArtist: typeof record.albumArtist === 'string' ? record.albumArtist : null,
      durationMs: typeof record.durationMs === 'number' ? record.durationMs : null,
      lrcUri: typeof record.lrcUri === 'string' ? record.lrcUri : null,
    });
  }
  return tracks;
}

/** Encodes playlist tracks in the compact stored shape kept in saved_playlists.tracksJson. */
export function encodeStoredTracks(tracks: GeneratedTrack[]): string {
  return JSON.stringify(tracks.map(toStoredTrack));
}
