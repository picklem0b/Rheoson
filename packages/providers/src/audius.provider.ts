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

const DISCOVERY_URL = "https://api.audius.co";
const HOST_TTL_MS = 10 * 60 * 1000;
const APP_NAME = "rheoson";

type AudiusHostResponse = {
  data?: string[];
};

type AudiusUser = { id?: string; name?: string; handle?: string } | null;

type AudiusArtist = {
  id?: string;
  name?: string;
  handle?: string;
  permalink?: string;
  bio?: string | null;
  location?: string | null;
  profile_picture?: Record<string, string | undefined> | null;
  cover_photo?: Record<string, string | undefined> | null;
  follower_count?: number;
  followee_count?: number;
  track_count?: number;
  album_count?: number;
  playlist_count?: number;
  verified?: boolean;
  is_verified?: boolean;
} | null;

type AudiusArtistResponse = {
  data?: AudiusArtist;
};

type AudiusAlbumBacklink = {
  playlist_id?: number | string;
  playlist_name?: string;
} | null;

type AudiusTrack = {
  id: string;
  title: string;
  duration: number;
  permalink?: string;
  genre?: string | null;
  artwork?: Record<string, string | undefined> | null;
  user?: AudiusUser;
  album_backlink?: AudiusAlbumBacklink;
};

type AudiusTrackResponse = {
  data?: AudiusTrack | AudiusTrack[];
};

type AudiusPlaylist = {
  id: string;
  playlist_name: string;
  is_album?: boolean;
  track_count?: number;
  permalink?: string;
  artwork?: Record<string, string | undefined> | null;
  user?: AudiusUser;
};

type AudiusPlaylistResponse = {
  data?: AudiusPlaylist[];
};

type AudiusUserResponse = {
  data?: AudiusArtist[];
};

let hostCache: { host: string; expiresAt: number } | null = null;

async function resolveHost(): Promise<string> {
  if (hostCache && hostCache.expiresAt > Date.now()) {
    return hostCache.host;
  }

  const response = await fetch(DISCOVERY_URL, { headers: { accept: "application/json" } });

  if (!response.ok) {
    throw new ProviderError("audius", `Host discovery failed with ${response.status}`);
  }

  const payload = (await response.json()) as AudiusHostResponse;
  const hosts = payload.data ?? [];
  const host = hosts[Math.floor(Math.random() * hosts.length)];

  if (!host) {
    throw new ProviderError("audius", "Host discovery returned no hosts");
  }

  hostCache = { host, expiresAt: Date.now() + HOST_TTL_MS };

  return host;
}

function buildUrl(host: string, path: string, params: Record<string, string | number> = {}) {
  const url = new URL(path, host);
  url.searchParams.set("app_name", APP_NAME);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const apiKey = process.env.AUDIUS_API_KEY;

  if (apiKey) {
    url.searchParams.set("api_key", apiKey);
  }

  return url;
}

async function requestJson<T>(path: string, params?: Record<string, string | number>): Promise<T> {
  const host = await resolveHost();
  const response = await fetch(buildUrl(host, path, params), {
    cache: "no-store",
    headers: { accept: "application/json" },
  });

  if (response.status === 404) {
    throw new ProviderError("audius", "Track not found", 404);
  }

  if (!response.ok) {
    throw new ProviderError("audius", `Audius responded with ${response.status}`);
  }

  return (await response.json()) as T;
}

function artworkUrl(raw: { artwork?: Record<string, string | undefined> | null }): string | null {
  const artwork = raw.artwork ?? {};

  return artwork["480x480"] ?? artwork["150x150"] ?? null;
}

function toTrack(raw: AudiusTrack): Track {
  /* A track published inside an album carries that release's id, which is the
     numeric playlist id the album screen can open. */
  const release = raw.album_backlink ?? null;
  const releaseId =
    release?.playlist_id === undefined || release.playlist_id === null
      ? null
      : String(release.playlist_id);

  return {
    id: raw.id,
    provider: "audius",
    title: raw.title,
    artist: raw.user?.name ?? raw.user?.handle ?? "Unknown artist",
    artistId: raw.user?.id ?? null,
    artworkUrl: artworkUrl(raw),
    durationSeconds: Math.max(0, Math.round(raw.duration ?? 0)),
    streamUrl: null,
    permalinkUrl: raw.permalink ? `https://audius.co${raw.permalink}` : null,
    genre: raw.genre?.trim() ? raw.genre.trim() : null,
    releaseId,
    releaseTitle: release?.playlist_name ?? null,
    releaseKind: releaseId ? "album" : null,
  };
}

function toPublicPlaylist(raw: AudiusPlaylist): PublicPlaylist {
  return {
    id: raw.id,
    provider: "audius",
    title: raw.playlist_name,
    artist: raw.user?.name ?? raw.user?.handle ?? "Unknown curator",
    artworkUrl: artworkUrl(raw),
    trackCount: Math.max(0, Math.round(raw.track_count ?? 0)),
    permalinkUrl: raw.permalink ? `https://audius.co${raw.permalink}` : null,
  };
}

async function searchArtistRows(query: string, limit: number): Promise<AudiusArtist[]> {
  const trimmed = query.trim();

  if (trimmed.length === 0) {
    return [];
  }

  const payload = await requestJson<AudiusUserResponse>("/v1/users/search", {
    query: trimmed,
    limit,
  });

  return Array.isArray(payload.data) ? payload.data.filter(Boolean) : [];
}

async function albumsForArtist(artistId: string | undefined, limit: number): Promise<Album[]> {
  if (!artistId) {
    return [];
  }

  const payload = await requestJson<AudiusPlaylistResponse>(`/v1/users/${artistId}/albums`, {
    limit,
    offset: 0,
  }).catch(() => null);

  const rows = Array.isArray(payload?.data) ? payload.data : [];

  return rows.map(toAlbum);
}

async function searchCatalogues(query: string, options: SearchOptions) {
  const trimmed = query.trim();

  if (trimmed.length === 0) {
    return [];
  }

  const payload = await requestJson<AudiusPlaylistResponse>("/v1/playlists/search", {
    query: trimmed,
    limit: Math.min(options.limit ?? 20, 100),
    offset: options.offset ?? 0,
  });

  return Array.isArray(payload.data) ? payload.data : [];
}

function count(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : undefined;
}

function toArtist(raw: NonNullable<AudiusArtist>): Artist {
  const picture = raw.profile_picture ?? {};
  const cover = raw.cover_photo ?? {};
  const bio = raw.bio?.trim();
  const location = raw.location?.trim();

  return {
    id: raw.id ?? "",
    provider: "audius",
    name: raw.name ?? raw.handle ?? "Unknown artist",
    handle: raw.handle ?? null,
    artworkUrl: picture["480x480"] ?? picture["150x150"] ?? picture["1000x1000"] ?? null,
    permalinkUrl: raw.permalink ? `https://audius.co${raw.permalink}` : null,
    bio: bio ? bio : null,
    location: location ? location : null,
    coverArtworkUrl: cover["640x"] ?? cover["2000x"] ?? null,
    followerCount: count(raw.follower_count),
    followingCount: count(raw.followee_count),
    trackCount: count(raw.track_count),
    albumCount: count(raw.album_count),
    playlistCount: count(raw.playlist_count),
    verified: Boolean(raw.verified ?? raw.is_verified),
  };
}

function toAlbum(raw: AudiusPlaylist): Album {
  return {
    id: raw.id,
    provider: "audius",
    title: raw.playlist_name,
    artist: raw.user?.name ?? raw.user?.handle ?? "Unknown artist",
    artworkUrl: artworkUrl(raw),
    trackCount: Math.max(0, Math.round(raw.track_count ?? 0)),
    permalinkUrl: raw.permalink ? `https://audius.co${raw.permalink}` : null,
  };
}

async function withStreamUrl(track: Track): Promise<Track> {
  const host = await resolveHost();

  return {
    ...track,
    streamUrl: buildUrl(host, `/v1/tracks/${track.id}/stream`).toString(),
  };
}

export const audiusProvider: MusicProvider = {
  id: "audius",
  label: "Audius",

  async searchTracks(query: string, options: SearchOptions = {}): Promise<Track[]> {
    const trimmed = query.trim();

    if (trimmed.length === 0) {
      return [];
    }

    const payload = await requestJson<AudiusTrackResponse>("/v1/tracks/search", {
      query: trimmed,
      limit: Math.min(options.limit ?? 20, 100),
      offset: options.offset ?? 0,
    });

    const rows = Array.isArray(payload.data) ? payload.data : [];

    return rows.map(toTrack);
  },

  async searchArtists(query: string, options: SearchOptions = {}): Promise<Artist[]> {
    const rows = await searchArtistRows(query, Math.min(options.limit ?? 8, 100));

    return rows.filter((row): row is NonNullable<AudiusArtist> => Boolean(row?.id)).map(toArtist);
  },

  async searchAlbums(query: string, options: SearchOptions = {}): Promise<Album[]> {
    const limit = options.limit ?? 12;
    const rows = await searchCatalogues(query, options);
    const tagged = rows.filter((row) => row.is_album).map(toAlbum);

    if (tagged.length > 0) {
      return tagged.slice(0, limit);
    }

    /* Playlist search rarely marks its rows as albums, so the albums shelf is
       built from the matching artists' own release lists instead. */
    const artists = await searchArtistRows(query, 3).catch(() => [] as AudiusArtist[]);
    const found = await Promise.all(
      artists.slice(0, 2).map((artist) => albumsForArtist(artist?.id, 6)),
    );
    const seen = new Set<string>();

    return found
      .flat()
      .filter((album) => {
        if (seen.has(album.id)) {
          return false;
        }

        seen.add(album.id);

        return true;
      })
      .slice(0, limit);
  },

  async searchPlaylists(query: string, options: SearchOptions = {}): Promise<PublicPlaylist[]> {
    const rows = await searchCatalogues(query, options);

    return rows
      .filter((row) => !row.is_album)
      .map(toPublicPlaylist)
      .slice(0, options.limit ?? 12);
  },

  async getPlaylistTracks(playlistId: string): Promise<Track[]> {
    const payload = await requestJson<AudiusTrackResponse>(`/v1/playlists/${playlistId}/tracks`);
    const rows = Array.isArray(payload.data) ? payload.data : [];

    return rows.map(toTrack);
  },

  async trendingTracks(options: TrendingOptions = {}): Promise<Track[]> {
    const payload = await requestJson<AudiusTrackResponse>("/v1/tracks/trending", {
      time: options.period ?? "week",
      limit: Math.min(options.limit ?? 12, 100),
    });

    const rows = Array.isArray(payload.data) ? payload.data : [];

    return rows.map(toTrack);
  },

  async getArtistAlbums(artistId: string, options: SearchOptions = {}): Promise<Album[]> {
    /* The albums endpoint is the one that knows about releases; the generic
       playlists endpoint reports is_album: false for every release it returns. */
    const payload = await requestJson<AudiusPlaylistResponse>(`/v1/users/${artistId}/albums`, {
      limit: Math.min(options.limit ?? 20, 100),
      offset: options.offset ?? 0,
    });

    const rows = Array.isArray(payload.data) ? payload.data : [];

    return rows.map(toAlbum).slice(0, options.limit ?? 20);
  },

  async getArtistPlaylists(
    artistId: string,
    options: SearchOptions = {},
  ): Promise<PublicPlaylist[]> {
    /* Releases come back from the albums endpoint; this one is the artist's
       own playlists, which is a different shelf on the profile. */
    const payload = await requestJson<AudiusPlaylistResponse>(`/v1/users/${artistId}/playlists`, {
      limit: Math.min(options.limit ?? 20, 100),
      offset: options.offset ?? 0,
    });

    const rows = Array.isArray(payload.data) ? payload.data : [];

    return rows
      .filter((row) => !row.is_album)
      .map(toPublicPlaylist)
      .slice(0, options.limit ?? 20);
  },

  async getArtist(artistId: string): Promise<Artist | null> {
    try {
      const payload = await requestJson<AudiusArtistResponse>(`/v1/users/${artistId}`);

      if (!payload.data?.id) {
        return null;
      }

      return toArtist(payload.data);
    } catch (error) {
      if (error instanceof ProviderError && error.status === 404) {
        return null;
      }

      throw error;
    }
  },

  async getArtistTracks(artistId: string, options: SearchOptions = {}): Promise<Track[]> {
    const payload = await requestJson<AudiusTrackResponse>(`/v1/users/${artistId}/tracks`, {
      limit: Math.min(options.limit ?? 20, 100),
      offset: options.offset ?? 0,
      sort: "plays",
    });

    const rows = Array.isArray(payload.data) ? payload.data : [];

    return rows.map(toTrack);
  },

  async getTrack(id: string): Promise<Track | null> {
    try {
      const payload = await requestJson<AudiusTrackResponse>(`/v1/tracks/${id}`);

      if (!payload.data || Array.isArray(payload.data)) {
        return null;
      }

      return await withStreamUrl(toTrack(payload.data));
    } catch (error) {
      if (error instanceof ProviderError && error.status === 404) {
        return null;
      }

      throw error;
    }
  },
};
