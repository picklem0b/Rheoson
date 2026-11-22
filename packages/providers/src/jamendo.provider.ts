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
 * Jamendo is the one catalogue here that streams full-length audio under
 * Creative Commons licences. It needs a free client id, so the adapter is only
 * registered when JAMENDO_CLIENT_ID is set; without it the app simply offers
 * the other catalogues.
 */
const API = "https://api.jamendo.com/v3.0";
const TIMEOUT = 7000;

const TRACK_PREFIX = "jm-";
const ARTIST_PREFIX = "jm-artist-";
const ALBUM_PREFIX = "jm-album-";
const PLAYLIST_PREFIX = "jm-playlist-";

type JamendoTrackRow = {
  id?: string;
  name?: string;
  duration?: number;
  audio?: string;
  image?: string;
  album_name?: string;
  album_id?: string;
  artist_name?: string;
  artist_id?: string;
  genre?: string;
};

type JamendoArtistRow = {
  id?: string;
  name?: string;
  image?: string;
  album_count?: number;
};

type JamendoAlbumRow = {
  id?: string;
  name?: string;
  image?: string;
  artist_name?: string;
  tracks_count?: number;
};

type JamendoPlaylistRow = {
  id?: string;
  name?: string;
  image?: string;
  user_name?: string;
  tracks_count?: number;
};

type JamendoResponse<T> = { results?: T[] };

function clientId(): string | null {
  return process.env.JAMENDO_CLIENT_ID?.trim() || null;
}

async function getJson<T>(
  path: string,
  params: Record<string, string | number> = {},
): Promise<T[]> {
  const id = clientId();

  if (!id) {
    return [];
  }

  const url = new URL(`${API}${path}`);

  url.searchParams.set("client_id", id);
  url.searchParams.set("format", "json");
  url.searchParams.set("audioformat", "mp32");

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "Rheoson/0.1" },
      signal: AbortSignal.timeout(TIMEOUT),
    });

    if (!response.ok) {
      throw new ProviderError("jamendo", "Jamendo did not answer.", response.status);
    }

    const body = (await response.json().catch(() => null)) as JamendoResponse<T> | null;

    return Array.isArray(body?.results) ? body.results : [];
  } catch (error) {
    if (error instanceof ProviderError) {
      throw error;
    }

    return [];
  }
}

function bareId(id: string, prefix: string): string {
  const trimmed = id.trim();

  return trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
}

function toTrack(raw: JamendoTrackRow): Track | null {
  if (!raw.id || !raw.name) {
    return null;
  }

  return {
    id: `${TRACK_PREFIX}${raw.id}`,
    provider: "jamendo",
    title: raw.name,
    artist: raw.artist_name ?? "Unknown artist",
    artistId: raw.artist_id ? `${ARTIST_PREFIX}${raw.artist_id}` : null,
    artworkUrl: raw.image ?? null,
    durationSeconds: Math.max(0, Math.round(raw.duration ?? 0)),
    /* Jamendo serves the whole track, not a preview. */
    streamUrl: raw.audio ?? null,
    permalinkUrl: null,
    genre: raw.genre?.trim() ? raw.genre.trim() : null,
    releaseId: raw.album_id ? `${ALBUM_PREFIX}${raw.album_id}` : null,
    releaseTitle: raw.album_name ?? null,
    releaseKind: raw.album_id ? "album" : null,
  };
}

export const jamendoProvider: MusicProvider = {
  id: "jamendo",
  label: "Jamendo",

  async searchTracks(query: string, options: SearchOptions = {}): Promise<Track[]> {
    const rows = await getJson<JamendoTrackRow>("/tracks/", {
      search: query,
      limit: Math.min(options.limit ?? 20, 50),
      offset: options.offset ?? 0,
      include: "musicinfo",
    });

    return rows.map(toTrack).filter((track): track is Track => track !== null);
  },

  async searchArtists(query: string, options: SearchOptions = {}): Promise<Artist[]> {
    const rows = await getJson<JamendoArtistRow>("/artists/", {
      search: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return rows.flatMap((row) =>
      row.id && row.name
        ? [
            {
              id: `${ARTIST_PREFIX}${row.id}`,
              provider: "jamendo" as const,
              name: row.name,
              handle: null,
              artworkUrl: row.image ?? null,
              permalinkUrl: null,
              albumCount: row.album_count,
            },
          ]
        : [],
    );
  },

  async searchAlbums(query: string, options: SearchOptions = {}): Promise<Album[]> {
    const rows = await getJson<JamendoAlbumRow>("/albums/", {
      search: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return rows.flatMap((row) =>
      row.id && row.name
        ? [
            {
              id: `${ALBUM_PREFIX}${row.id}`,
              provider: "jamendo" as const,
              title: row.name,
              artist: row.artist_name ?? "Unknown artist",
              artworkUrl: row.image ?? null,
              trackCount: row.tracks_count ?? 0,
              permalinkUrl: null,
            },
          ]
        : [],
    );
  },

  async searchPlaylists(query: string, options: SearchOptions = {}): Promise<PublicPlaylist[]> {
    const rows = await getJson<JamendoPlaylistRow>("/playlists/", {
      search: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return rows.flatMap((row) =>
      row.id && row.name
        ? [
            {
              id: `${PLAYLIST_PREFIX}${row.id}`,
              provider: "jamendo" as const,
              title: row.name,
              artist: row.user_name ?? "Jamendo",
              artworkUrl: row.image ?? null,
              trackCount: row.tracks_count ?? 0,
              permalinkUrl: null,
            },
          ]
        : [],
    );
  },

  async getPlaylistTracks(playlistId: string): Promise<Track[]> {
    const id = bareId(playlistId, PLAYLIST_PREFIX);
    const rows = await getJson<JamendoTrackRow>("/playlists/tracks/", { id, limit: 100 });

    return rows.map(toTrack).filter((track): track is Track => track !== null);
  },

  async getTrack(id: string): Promise<Track | null> {
    const bare = bareId(id, TRACK_PREFIX);
    const rows = await getJson<JamendoTrackRow>("/tracks/", { id: bare });

    return rows.map(toTrack).find((track): track is Track => track !== null) ?? null;
  },

  async trendingTracks(options: TrendingOptions = {}): Promise<Track[]> {
    const rows = await getJson<JamendoTrackRow>("/tracks/", {
      order: options.period === "month" ? "popularity_month" : "popularity_week",
      limit: Math.min(options.limit ?? 12, 50),
    });

    return rows.map(toTrack).filter((track): track is Track => track !== null);
  },

  async getArtistAlbums(artistId: string, options: SearchOptions = {}): Promise<Album[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson<JamendoAlbumRow>("/artists/albums/", {
      id,
      limit: Math.min(options.limit ?? 20, 50),
    });

    return rows.flatMap((row) =>
      row.id && row.name
        ? [
            {
              id: `${ALBUM_PREFIX}${row.id}`,
              provider: "jamendo" as const,
              title: row.name,
              artist: row.artist_name ?? "Unknown artist",
              artworkUrl: row.image ?? null,
              trackCount: row.tracks_count ?? 0,
              permalinkUrl: null,
            },
          ]
        : [],
    );
  },

  async getArtist(artistId: string): Promise<Artist | null> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson<JamendoArtistRow>("/artists/", { id });
    const row = rows[0];

    if (!row?.id || !row.name) {
      return null;
    }

    return {
      id: `${ARTIST_PREFIX}${row.id}`,
      provider: "jamendo",
      name: row.name,
      handle: null,
      artworkUrl: row.image ?? null,
      permalinkUrl: null,
      albumCount: row.album_count,
    };
  },

  async getArtistTracks(artistId: string, options: SearchOptions = {}): Promise<Track[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson<JamendoTrackRow>("/artists/tracks/", {
      id,
      limit: Math.min(options.limit ?? 20, 50),
    });

    return rows.map(toTrack).filter((track): track is Track => track !== null);
  },

  async getArtistPlaylists(
    artistId: string,
    options: SearchOptions = {},
  ): Promise<PublicPlaylist[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson<JamendoPlaylistRow>("/artists/playlists/", {
      id,
      limit: Math.min(options.limit ?? 20, 50),
    });

    return rows.flatMap((row) =>
      row.id && row.name
        ? [
            {
              id: `${PLAYLIST_PREFIX}${row.id}`,
              provider: "jamendo" as const,
              title: row.name,
              artist: row.user_name ?? "Jamendo",
              artworkUrl: row.image ?? null,
              trackCount: row.tracks_count ?? 0,
              permalinkUrl: null,
            },
          ]
        : [],
    );
  },
};
