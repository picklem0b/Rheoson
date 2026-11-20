import { type MusicProvider, ProviderError, type SearchOptions, type Track } from "./types";

const DISCOVERY_URL = "https://api.audius.co";
const HOST_TTL_MS = 10 * 60 * 1000;
const APP_NAME = "rheoson";

type AudiusHostResponse = {
  data?: string[];
};

type AudiusTrack = {
  id: string;
  title: string;
  duration: number;
  permalink?: string;
  artwork?: Record<string, string | undefined> | null;
  user?: { name?: string; handle?: string } | null;
};

type AudiusTrackResponse = {
  data?: AudiusTrack | AudiusTrack[];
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

function toTrack(raw: AudiusTrack): Track {
  const artwork = raw.artwork ?? {};

  return {
    id: raw.id,
    provider: "audius",
    title: raw.title,
    artist: raw.user?.name ?? raw.user?.handle ?? "Unknown artist",
    artworkUrl: artwork["480x480"] ?? artwork["150x150"] ?? null,
    durationSeconds: Math.max(0, Math.round(raw.duration ?? 0)),
    streamUrl: null,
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
