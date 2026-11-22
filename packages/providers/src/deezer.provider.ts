import {
  type Album,
  type Artist,
  type MusicProvider,
  ProviderError,
  type PublicPlaylist,
  type SearchOptions,
  type Track,
  type TrendingOptions,
} from "./types";

/**
 * Deezer's public catalogue: no key, no account, and every track carries a
 * 30-second preview plus full artist, album and artwork metadata. That is the
 * catalogue Audius usually cannot answer for — major-label releases — at
 * preview length rather than full length.
 */
const API = "https://api.deezer.com";
const TIMEOUT = 6500;

const TRACK_PREFIX = "dz-";
const ARTIST_PREFIX = "dz-artist-";
const ALBUM_PREFIX = "dz-album-";
const PLAYLIST_PREFIX = "dz-playlist-";

type DzArtistRef = { id?: number; name?: string };

type DzAlbumRef = {
  id?: number;
  title?: string;
  cover_xl?: string;
  cover_big?: string;
  cover_medium?: string;
  nb_tracks?: number;
};

type DzTrackRow = {
  id?: number;
  title?: string;
  duration?: number;
  preview?: string;
  artist?: DzArtistRef;
  album?: DzAlbumRef;
  genre?: { name?: string };
};

type DzArtistRow = {
  id?: number;
  name?: string;
  picture_xl?: string;
  picture_big?: string;
  picture_medium?: string;
  nb_fan?: number;
  nb_album?: number;
};

type DzAlbumRow = {
  id?: number;
  title?: string;
  cover_xl?: string;
  cover_big?: string;
  cover_medium?: string;
  nb_tracks?: number;
  artist?: DzArtistRef;
};

type DzPlaylistRow = {
  id?: number;
  title?: string;
  picture_xl?: string;
  picture_big?: string;
  picture_medium?: string;
  nb_tracks?: number;
  user?: { name?: string };
};

type DzList<T> = { data?: T[]; error?: { message?: string } };

function artworkUrl(
  source: { cover_xl?: string; cover_big?: string; cover_medium?: string } | undefined,
): string | null {
  return source?.cover_xl ?? source?.cover_big ?? source?.cover_medium ?? null;
}

async function getJson<T>(
  path: string,
  params: Record<string, string | number> = {},
): Promise<T | null> {
  const url = new URL(`${API}${path}`);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "Rheoson/0.1" },
      signal: AbortSignal.timeout(TIMEOUT),
    });

    /* Deezer reports some errors with HTTP 200 and an `error` body. */
    if (!response.ok) {
      return null;
    }

    const body = (await response.json().catch(() => null)) as T | null;

    if (body && typeof body === "object" && "error" in body && body.error) {
      return null;
    }

    return body;
  } catch (error) {
    if (error instanceof ProviderError) {
      throw error;
    }

    return null;
  }
}

function bareId(id: string, prefix: string): string | null {
  const trimmed = id.trim();

  return trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
}

function toTrack(raw: DzTrackRow): Track | null {
  if (typeof raw.id !== "number" || !raw.title) {
    return null;
  }

  return {
    id: `${TRACK_PREFIX}${raw.id}`,
    provider: "deezer",
    title: raw.title,
    artist: raw.artist?.name ?? "Unknown artist",
    artistId: typeof raw.artist?.id === "number" ? `${ARTIST_PREFIX}${raw.artist.id}` : null,
    artworkUrl: artworkUrl(raw.album),
    durationSeconds: Math.max(0, Math.round(raw.duration ?? 0)),
    /* The preview URL is what this catalogue can play; it is refreshed when the
       track is resolved again, because Deezer signs it with an expiry. */
    streamUrl: raw.preview ?? null,
    permalinkUrl: null,
    genre: raw.genre?.name ?? null,
    releaseId: typeof raw.album?.id === "number" ? `${ALBUM_PREFIX}${raw.album.id}` : null,
    releaseTitle: raw.album?.title ?? null,
    releaseKind: "album",
    previewSeconds: 30,
  };
}

function toArtist(raw: DzArtistRow): Artist | null {
  if (typeof raw.id !== "number" || !raw.name) {
    return null;
  }

  return {
    id: `${ARTIST_PREFIX}${raw.id}`,
    provider: "deezer",
    name: raw.name,
    handle: null,
    artworkUrl: raw.picture_xl ?? raw.picture_big ?? raw.picture_medium ?? null,
    permalinkUrl: null,
    followerCount: raw.nb_fan,
    albumCount: raw.nb_album,
    verified: false,
  };
}

function toAlbum(raw: DzAlbumRow): Album | null {
  if (typeof raw.id !== "number" || !raw.title) {
    return null;
  }

  return {
    id: `${ALBUM_PREFIX}${raw.id}`,
    provider: "deezer",
    title: raw.title,
    artist: raw.artist?.name ?? "Unknown artist",
    artworkUrl: artworkUrl(raw),
    trackCount: Math.max(0, Math.round(raw.nb_tracks ?? 0)),
    permalinkUrl: null,
  };
}

function toPublicPlaylist(raw: DzPlaylistRow): PublicPlaylist | null {
  if (typeof raw.id !== "number" || !raw.title) {
    return null;
  }

  return {
    id: `${PLAYLIST_PREFIX}${raw.id}`,
    provider: "deezer",
    title: raw.title,
    artist: raw.user?.name ?? "Deezer",
    artworkUrl: raw.picture_xl ?? raw.picture_big ?? raw.picture_medium ?? null,
    trackCount: Math.max(0, Math.round(raw.nb_tracks ?? 0)),
    permalinkUrl: null,
  };
}

function clean<T>(rows: (T | null)[] | undefined): T[] {
  return (rows ?? []).filter((row): row is T => row !== null);
}

export const deezerProvider: MusicProvider = {
  id: "deezer",
  label: "Deezer",

  async searchTracks(query: string, options: SearchOptions = {}): Promise<Track[]> {
    const body = await getJson<DzList<DzTrackRow>>("/search", {
      q: query,
      limit: Math.min(options.limit ?? 20, 50),
      index: options.offset ?? 0,
    });

    return clean((body?.data ?? []).map(toTrack));
  },

  async searchArtists(query: string, options: SearchOptions = {}): Promise<Artist[]> {
    const body = await getJson<DzList<DzArtistRow>>("/search/artist", {
      q: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return clean((body?.data ?? []).map(toArtist));
  },

  async searchAlbums(query: string, options: SearchOptions = {}): Promise<Album[]> {
    const body = await getJson<DzList<DzAlbumRow>>("/search/album", {
      q: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return clean((body?.data ?? []).map(toAlbum));
  },

  async searchPlaylists(query: string, options: SearchOptions = {}): Promise<PublicPlaylist[]> {
    const body = await getJson<DzList<DzPlaylistRow>>("/search/playlist", {
      q: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return clean((body?.data ?? []).map(toPublicPlaylist));
  },

  async getPlaylistTracks(playlistId: string): Promise<Track[]> {
    const id = bareId(playlistId, PLAYLIST_PREFIX);
    const body = await getJson<DzList<DzTrackRow>>(`/playlist/${id}/tracks`, { limit: 100 });

    return clean((body?.data ?? []).map(toTrack));
  },

  async getTrack(id: string): Promise<Track | null> {
    const bare = bareId(id, TRACK_PREFIX);
    const raw = await getJson<DzTrackRow>(`/track/${bare}`);
    const track = raw ? toTrack(raw) : null;

    return track ? { ...track, streamUrl: raw?.preview ?? null } : null;
  },

  async trendingTracks(options: TrendingOptions = {}): Promise<Track[]> {
    const body = await getJson<DzList<DzTrackRow>>("/chart/0/tracks", {
      limit: Math.min(options.limit ?? 12, 50),
    });

    return clean((body?.data ?? []).map(toTrack));
  },

  async getArtistAlbums(artistId: string, options: SearchOptions = {}): Promise<Album[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const body = await getJson<DzList<DzAlbumRow>>(`/artist/${id}/albums`, {
      limit: Math.min(options.limit ?? 20, 50),
    });

    return clean((body?.data ?? []).map(toAlbum));
  },

  async getArtist(artistId: string): Promise<Artist | null> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const raw = await getJson<DzArtistRow>(`/artist/${id}`);

    return raw ? toArtist(raw) : null;
  },

  async getArtistTracks(artistId: string, options: SearchOptions = {}): Promise<Track[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const body = await getJson<DzList<DzTrackRow>>(`/artist/${id}/top`, {
      limit: Math.min(options.limit ?? 20, 50),
    });

    return clean((body?.data ?? []).map(toTrack));
  },

  async getArtistPlaylists(
    artistId: string,
    options: SearchOptions = {},
  ): Promise<PublicPlaylist[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const body = await getJson<DzList<DzPlaylistRow>>(`/artist/${id}/playlists`, {
      limit: Math.min(options.limit ?? 20, 50),
    });

    return clean((body?.data ?? []).map(toPublicPlaylist));
  },
};
