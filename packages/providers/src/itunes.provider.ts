import type {
  Album,
  Artist,
  MusicProvider,
  PublicPlaylist,
  SearchOptions,
  Track,
  TrendingOptions,
} from "./types";

/**
 * Apple's iTunes Search API: key-less, covers essentially the whole commercial
 * catalogue, and hands back a 30-second preview plus artwork for every song.
 * There is no chart feed and no public playlist search, so those shelves stay
 * empty and the other catalogues cover them.
 */
const API = "https://itunes.apple.com";
const TIMEOUT = 6500;

const TRACK_PREFIX = "it-";
const ARTIST_PREFIX = "it-artist-";
const ALBUM_PREFIX = "it-album-";

type ItunesRow = {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  trackName?: string;
  trackTimeMillis?: number;
  previewUrl?: string;
  primaryGenreName?: string;
  artistId?: number;
  artistName?: string;
  collectionId?: number;
  collectionName?: string;
  trackCount?: number;
  artworkUrl100?: string;
  artworkUrl60?: string;
};

type ItunesResponse = { resultCount?: number; results?: ItunesRow[] };

async function getJson(
  path: string,
  params: Record<string, string | number>,
): Promise<ItunesRow[]> {
  const url = new URL(`${API}${path}`);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "Rheoson/0.1" },
      signal: AbortSignal.timeout(TIMEOUT),
    });

    if (!response.ok) {
      return [];
    }

    const body = (await response.json().catch(() => null)) as ItunesResponse | null;

    return Array.isArray(body?.results) ? body.results : [];
  } catch {
    return [];
  }
}

/** iTunes returns 100px artwork; the catalogue serves the same asset at 600. */
function artwork(url: string | undefined, size = 600): string | null {
  if (!url) {
    return null;
  }

  return url.replace(/\/\d+x\d+bb\./, `/${size}x${size}bb.`);
}

function bareId(id: string, prefix: string): string {
  const trimmed = id.trim();

  return trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
}

function toTrack(raw: ItunesRow): Track | null {
  if (typeof raw.trackId !== "number" || !raw.trackName) {
    return null;
  }

  return {
    id: `${TRACK_PREFIX}${raw.trackId}`,
    provider: "itunes",
    title: raw.trackName,
    artist: raw.artistName ?? "Unknown artist",
    artistId: typeof raw.artistId === "number" ? `${ARTIST_PREFIX}${raw.artistId}` : null,
    artworkUrl: artwork(raw.artworkUrl100),
    durationSeconds: Math.max(0, Math.round((raw.trackTimeMillis ?? 0) / 1000)),
    /* The preview URL is short-lived, so it is fetched again when it plays. */
    streamUrl: raw.previewUrl ?? null,
    permalinkUrl: null,
    genre: raw.primaryGenreName ?? null,
    releaseId: typeof raw.collectionId === "number" ? `${ALBUM_PREFIX}${raw.collectionId}` : null,
    releaseTitle: raw.collectionName ?? null,
    releaseKind: "album",
    previewSeconds: 30,
  };
}

function toAlbum(raw: ItunesRow): Album | null {
  if (typeof raw.collectionId !== "number" || !raw.collectionName) {
    return null;
  }

  return {
    id: `${ALBUM_PREFIX}${raw.collectionId}`,
    provider: "itunes",
    title: raw.collectionName,
    artist: raw.artistName ?? "Unknown artist",
    artworkUrl: artwork(raw.artworkUrl100),
    trackCount: Math.max(0, Math.round(raw.trackCount ?? 0)),
    permalinkUrl: null,
  };
}

export const itunesProvider: MusicProvider = {
  id: "itunes",
  label: "iTunes",

  async searchTracks(query: string, options: SearchOptions = {}): Promise<Track[]> {
    const rows = await getJson("/search", {
      media: "music",
      entity: "song",
      term: query,
      limit: Math.min(options.limit ?? 20, 50),
      offset: options.offset ?? 0,
    });

    return rows
      .filter((row) => row.kind === "song")
      .map(toTrack)
      .filter((track): track is Track => track !== null);
  },

  async searchArtists(query: string, options: SearchOptions = {}): Promise<Artist[]> {
    const rows = await getJson("/search", {
      media: "music",
      entity: "musicArtist",
      term: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return rows.flatMap((row) => {
      if (typeof row.artistId !== "number" || !row.artistName) {
        return [];
      }

      return [
        {
          id: `${ARTIST_PREFIX}${row.artistId}`,
          provider: "itunes" as const,
          name: row.artistName,
          handle: null,
          artworkUrl: null,
          permalinkUrl: null,
        },
      ];
    });
  },

  async searchAlbums(query: string, options: SearchOptions = {}): Promise<Album[]> {
    const rows = await getJson("/search", {
      media: "music",
      entity: "album",
      term: query,
      limit: Math.min(options.limit ?? 8, 25),
    });

    return rows
      .filter((row) => row.wrapperType === "collection" || row.collectionId !== undefined)
      .map(toAlbum)
      .filter((album): album is Album => album !== null);
  },

  async searchPlaylists(): Promise<PublicPlaylist[]> {
    /* Apple exposes no public playlist catalogue through this API. */
    return [];
  },

  async getPlaylistTracks(albumId: string): Promise<Track[]> {
    const id = bareId(albumId, ALBUM_PREFIX);
    const rows = await getJson("/lookup", { id, entity: "song", limit: 100 });

    return rows
      .filter((row) => row.kind === "song")
      .map(toTrack)
      .filter((track): track is Track => track !== null);
  },

  async getTrack(id: string): Promise<Track | null> {
    const bare = bareId(id, TRACK_PREFIX);
    const rows = await getJson("/lookup", { id: bare });
    const row = rows.find((item) => item.kind === "song" && String(item.trackId) === bare);
    const track = row ? toTrack(row) : null;

    return track ? { ...track, streamUrl: row?.previewUrl ?? null } : null;
  },

  async trendingTracks(_options: TrendingOptions = {}): Promise<Track[]> {
    /* No key-less chart feed with previews; the other catalogues fill Discover. */
    return [];
  },

  async getArtistAlbums(artistId: string, options: SearchOptions = {}): Promise<Album[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson("/lookup", {
      id,
      entity: "album",
      limit: Math.min(options.limit ?? 20, 50),
    });

    return rows
      .filter((row) => row.collectionId !== undefined)
      .map(toAlbum)
      .filter((album): album is Album => album !== null);
  },

  async getArtist(artistId: string): Promise<Artist | null> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson("/lookup", { id });
    const row = rows.find((item) => item.artistName);

    if (!row || typeof row.artistId !== "number" || !row.artistName) {
      return null;
    }

    return {
      id: `${ARTIST_PREFIX}${row.artistId}`,
      provider: "itunes",
      name: row.artistName,
      handle: null,
      artworkUrl: null,
      permalinkUrl: null,
    };
  },

  async getArtistTracks(artistId: string, options: SearchOptions = {}): Promise<Track[]> {
    const id = bareId(artistId, ARTIST_PREFIX);
    const rows = await getJson("/lookup", {
      id,
      entity: "song",
      limit: Math.min(options.limit ?? 20, 50),
    });

    return rows
      .filter((row) => row.kind === "song")
      .map(toTrack)
      .filter((track): track is Track => track !== null);
  },
};
