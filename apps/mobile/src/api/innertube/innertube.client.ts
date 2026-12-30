/**
 * Guest YouTube Music (InnerTube WEB_REMIX) client.
 * Scrapes the web config for API key, client version, and visitor data;
 * retries transient failures; refreshes stale visitor data; falls back to
 * YouTube WEB search when music search is empty; and walks playlist
 * continuations with limits. It needs no account cookie.
 */
import type {
  HomePage,
  YouTubeMusicEntity,
  YouTubeMusicEntityKind,
  YouTubeMusicTrack,
  YouTubePlaylistResult,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

import {
  FetchHttpTransport,
  HttpNetworkError,
  RequestTimeoutError,
  type HttpRequest,
  type HttpTransport,
} from '../http/http.transport';
import {
  ALBUM_SEARCH_FILTER,
  ARTIST_SEARCH_FILTER,
  CLIENT_IDS,
  CONFIG_REQUEST_TIMEOUT_MS,
  CONSENT_COOKIES,
  FALLBACK_WEB_KEY,
  FALLBACK_WEB_VERSION,
  MUSIC_API,
  PLAYLIST_SEARCH_FILTER,
  RELATED_REQUEST_TIMEOUT_MS,
  SEARCH_REQUEST_TIMEOUT_MS,
  SONG_SEARCH_FILTER,
  SUGGEST_API_URLS,
  VIDEO_SEARCH_FILTER,
  WEB_USER_AGENT,
  YOUTUBE_API,
  YOUTUBE_MUSIC_ORIGIN,
  YOUTUBE_ORIGIN,
  YOUTUBE_WEB_KEY,
  YOUTUBE_WEB_VERSION,
  YT_HOME_BROWSE_ID,
  YT_LIKED_BROWSE_ID,
  MAX_CONTINUATION_PAGES,
  extractPlaylistId,
  isValidVisitorData,
  playlistBrowseId,
} from './innertube.constants';
import {
  arrayField,
  asJsonObject,
  collectObjects,
  objField,
  stringField,
} from './innertube.json';
import {
  extractArtworkFromHeader,
  extractPlaylistAuthor,
  extractTitleFromHeader,
  genericContinuationToken,
  parseBackgroundHeroUrl,
  parseEntityRenderers,
  parseHomeChips,
  parseHomeContinuationShelves,
  parseHomeContinuationToken,
  parseHomeFeedSongs,
  parseHomeShelves,
  parsePlaylistRenderers,
  parseSongRenderers,
  playlistHeader,
  playlistTrackContainers,
  playlistTrackContinuationToken,
  trackCountFromHeader,
} from './innertube.parsers';

export const WEB_CONFIG_RETRY_COOLDOWN_MS = 30_000;
const LIKED_YT_SONGS_TITLE = 'Liked Yt Song';

export interface WebConfig {
  apiKey: string;
  clientVersion: string;
  visitorData: string | null;
}

export interface InnerTubeClientOptions {
  transport?: HttpTransport;
  language?: { hl: string; gl: string };
  now?: () => number;
}

export interface FetchPlaylistOptions {
  maxTracks?: number | null;
  progressive?: boolean;
  onPageLoaded?: (tracks: YouTubeMusicTrack[]) => void;
}

interface PostOptions {
  clientName: string;
  clientVersion: string;
  userAgent?: string;
  origin?: string;
  referer?: string;
  visitorData?: string | null;
  timeoutMs?: number;
  maxAttempts?: number;
}

interface BrowseOptions {
  params?: string | null;
  maxAttempts?: number;
  timeoutMs?: number;
}

/** Error carrying the HTTP status returned by an InnerTube request. */
export class InnerTubeHttpError extends Error {
  constructor(public readonly responseCode: number) {
    super(`InnerTube HTTP ${responseCode}`);
    this.name = 'InnerTubeHttpError';
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Scrapes a string config value from YouTube Music HTML and unescapes common JSON escapes. */
export function findConfigValue(html: string, key: string): string | null {
  if (!html.trim()) {
    return null;
  }
  const match = new RegExp(`"${escapeRegExp(key)}"\\s*:\\s*"([^"]+)"`).exec(html);
  if (!match?.[1]) {
    return null;
  }
  return match[1]
    .replace(/\\u003d/g, '=')
    .replace(/\\x3d/g, '=')
    .replace(/\\\//g, '/');
}

function isTransientError(error: unknown): boolean {
  if (error instanceof InnerTubeHttpError) {
    return (
      [400, 403, 408, 429].includes(error.responseCode) ||
      (error.responseCode >= 500 && error.responseCode <= 599)
    );
  }
  return error instanceof HttpNetworkError || error instanceof RequestTimeoutError;
}

function withCleanClientContext(body: Record<string, unknown>): Record<string, unknown> {
  const context = objField(body, 'context');
  const client = objField(context, 'client');
  if (!context || !client) {
    return body;
  }
  const cleanClient: Record<string, unknown> = { ...client, hl: 'en', gl: 'US' };
  delete cleanClient.visitorData;
  return {
    ...body,
    context: { ...context, client: cleanClient },
  };
}

function isYtLikedId(rawId: string): boolean {
  return rawId === 'LM' || rawId === 'VLM' || rawId === YT_LIKED_BROWSE_ID;
}

function isFinalPlaylistContinuation(root: unknown): boolean {
  const containers = playlistTrackContainers(root);
  if (
    containers.length === 0 ||
    containers.some((container) => playlistTrackContinuationToken(container) != null)
  ) {
    return false;
  }
  return containers.every((container) => {
    const rows = Array.isArray(container)
      ? container
      : arrayField(asJsonObject(container), 'contents');
    if (!rows) {
      return false;
    }
    return rows.every((item) => {
      const object = asJsonObject(item);
      const row =
        objField(object, 'musicResponsiveListItemRenderer') ??
        objField(object, 'playlistVideoRenderer');
      if (!row) {
        return false;
      }
      return (
        stringField(row, 'isPlayable') === 'false' ||
        stringField(row, 'displayPolicy') === 'MUSIC_ITEM_RENDERER_DISPLAY_POLICY_GREY_OUT' ||
        objField(row, 'unplayableText') != null
      );
    });
  });
}

function hasPlaylistContent(root: unknown): boolean {
  return (
    parseSongRenderers(root).length > 0 ||
    playlistHeader(root) != null ||
    playlistTrackContainers(root).length > 0
  );
}

export class InnerTubeClient {
  private readonly transport: HttpTransport;
  private readonly language: { hl: string; gl: string };
  private readonly now: () => number;
  private webConfig: WebConfig | null = null;
  private configPromise: Promise<WebConfig> | null = null;
  private lastConfigFetchAttemptMs = Number.NEGATIVE_INFINITY;

  constructor(options: InnerTubeClientOptions = {}) {
    this.transport = options.transport ?? new FetchHttpTransport();
    this.language = options.language ?? { hl: 'en', gl: 'US' };
    this.now = options.now ?? Date.now;
  }

  private buildContext(
    name: string,
    version: string,
    visitorData: string | null,
  ): Record<string, unknown> {
    const client: Record<string, unknown> = {
      clientName: name,
      clientVersion: version,
      hl: this.language.hl,
      gl: this.language.gl,
    };
    if (isValidVisitorData(visitorData)) {
      client.visitorData = visitorData;
    }
    return { client };
  }

  /** Returns cached web config, loading it on first use and sharing one in-flight load. */
  async getWebConfig(): Promise<WebConfig> {
    if (this.webConfig && isValidVisitorData(this.webConfig.visitorData)) {
      return this.webConfig;
    }
    if (!this.configPromise) {
      this.configPromise = this.loadWebConfig().finally(() => {
        this.configPromise = null;
      });
    }
    return this.configPromise;
  }

  /** Loads web config, refreshes missing visitor data, and falls back to constants with a retry cooldown. */
  private async loadWebConfig(): Promise<WebConfig> {
    const now = this.now();
    if (
      this.webConfig &&
      now - this.lastConfigFetchAttemptMs < WEB_CONFIG_RETRY_COOLDOWN_MS
    ) {
      return this.webConfig;
    }
    this.lastConfigFetchAttemptMs = now;
    try {
      const fetched = await this.fetchWebConfig();
      this.webConfig = fetched;
      if (isValidVisitorData(fetched.visitorData)) {
        return fetched;
      }
      const freshVisitor = await this.fetchFreshVisitorData();
      if (isValidVisitorData(freshVisitor)) {
        const resolved: WebConfig = { ...fetched, visitorData: freshVisitor };
        this.webConfig = resolved;
        return resolved;
      }
      return fetched;
    } catch {
      this.webConfig = this.webConfig ?? {
        apiKey: FALLBACK_WEB_KEY,
        clientVersion: FALLBACK_WEB_VERSION,
        visitorData: null,
      };
      return this.webConfig;
    }
  }

  /** Scrapes the music home page for API key, client version, and visitor data. */
  private async fetchWebConfig(): Promise<WebConfig> {
    const response = await this.transport.request(`${YOUTUBE_MUSIC_ORIGIN}/`, {
      method: 'GET',
      headers: {
        'User-Agent': WEB_USER_AGENT,
        Cookie: CONSENT_COOKIES,
      },
      timeoutMs: CONFIG_REQUEST_TIMEOUT_MS,
    });
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`YouTube Music config HTTP ${response.status}`);
    }
    const html = response.body;
    const visitor =
      findConfigValue(html, 'VISITOR_DATA') ?? findConfigValue(html, 'EOM_VISITOR_DATA');
    return {
      apiKey: findConfigValue(html, 'INNERTUBE_API_KEY') ?? FALLBACK_WEB_KEY,
      clientVersion:
        findConfigValue(html, 'INNERTUBE_CONTEXT_CLIENT_VERSION') ?? FALLBACK_WEB_VERSION,
      visitorData: isValidVisitorData(visitor) ? visitor : null,
    };
  }

  /** Tries visitor_id, then sw.js_data, then the config scrape for a fresh visitor token. */
  private async fetchFreshVisitorData(): Promise<string | null> {
    try {
      const response = await this.transport.request(`${MUSIC_API}/visitor_id`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': WEB_USER_AGENT,
          Origin: YOUTUBE_MUSIC_ORIGIN,
          Referer: `${YOUTUBE_MUSIC_ORIGIN}/`,
          Cookie: CONSENT_COOKIES,
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB_REMIX',
              clientVersion: this.webConfig?.clientVersion ?? FALLBACK_WEB_VERSION,
              hl: 'en',
              gl: 'US',
            },
          },
        }),
        timeoutMs: CONFIG_REQUEST_TIMEOUT_MS,
      });
      if (response.status >= 200 && response.status < 300) {
        const parsed = asJsonObject(JSON.parse(response.body));
        const token = stringField(objField(parsed, 'responseContext'), 'visitorData');
        if (isValidVisitorData(token)) {
          return token;
        }
      }
    } catch {
      // Fall through to sw.js_data.
    }
    try {
      const response = await this.transport.request(`${YOUTUBE_MUSIC_ORIGIN}/sw.js_data`, {
        method: 'GET',
        headers: {
          'User-Agent': WEB_USER_AGENT,
          Cookie: CONSENT_COOKIES,
        },
        timeoutMs: CONFIG_REQUEST_TIMEOUT_MS,
      });
      if (response.status >= 200 && response.status < 300) {
        const match =
          /["'](?:visitorData|VISITOR_DATA)["']\s*:\s*["']([^"']+)["']/.exec(response.body) ??
          /["']([A-Za-z0-9_-]{20,28}%3D*|[A-Za-z0-9+/=]{20,28})["']/.exec(response.body);
        const token = match?.[1];
        if (isValidVisitorData(token)) {
          return token;
        }
      }
    } catch {
      // Fall through to the config scrape.
    }
    try {
      const config = await this.fetchWebConfig();
      return isValidVisitorData(config.visitorData) ? config.visitorData : null;
    } catch {
      return null;
    }
  }

  /** Forces a config reload after a rejected request; returns null on failure. */
  private async refreshWebConfig(): Promise<WebConfig | null> {
    this.webConfig = null;
    const fresh = await this.fetchFreshVisitorData();
    if (!isValidVisitorData(fresh)) {
      return null;
    }
    const config: WebConfig = {
      apiKey: FALLBACK_WEB_KEY,
      clientVersion: FALLBACK_WEB_VERSION,
      visitorData: fresh,
    };
    this.webConfig = config;
    return config;
  }

  /**
   * Sends a JSON POST to InnerTube. Retries transient errors, strips any user
   * context, and retries HTTP 400 once with a clean client context.
   */
  private async post(
    url: string,
    body: Record<string, unknown>,
    options: PostOptions,
  ): Promise<Record<string, unknown>> {
    const maxAttempts = Math.max(1, options.maxAttempts ?? 2);
    const origin = options.origin ?? YOUTUBE_MUSIC_ORIGIN;
    const clientNameId = CLIENT_IDS[options.clientName] ?? options.clientName;
    let cleanContextRetry = false;
    let attempt = 0;
    let lastError: unknown;
    while (attempt < maxAttempts) {
      attempt += 1;
      const requestBody = cleanContextRetry ? withCleanClientContext(body) : body;
      let sanitizedBody = requestBody;
      if (objField(objField(requestBody, 'context'), 'user')) {
        const context = objField(requestBody, 'context');
        if (context) {
          const cleanContext = { ...context };
          delete cleanContext.user;
          sanitizedBody = { ...requestBody, context: cleanContext };
        }
      }
      const visitorData = cleanContextRetry ? null : options.visitorData;
      const hl = cleanContextRetry ? 'en' : this.language.hl;
      const gl = cleanContextRetry ? 'US' : this.language.gl;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': options.userAgent ?? WEB_USER_AGENT,
        Origin: origin,
        'X-Origin': origin,
        Referer: options.referer ?? `${origin}/`,
        'X-Goog-Api-Format-Version': '1',
        'X-YouTube-Client-Name': clientNameId,
        'X-YouTube-Client-Version': options.clientVersion,
        'Accept-Language': `${hl}-${gl},${hl};q=0.9,en;q=0.8`,
        Cookie: CONSENT_COOKIES,
      };
      if (isValidVisitorData(visitorData)) {
        headers['X-Goog-Visitor-Id'] = visitorData;
      }
      const request: HttpRequest = {
        method: 'POST',
        headers,
        body: JSON.stringify(sanitizedBody),
        timeoutMs: options.timeoutMs,
      };
      try {
        const response = await this.transport.request(url, request);
        if (response.status === 400 && !cleanContextRetry) {
          cleanContextRetry = true;
          attempt -= 1;
          continue;
        }
        if (response.status < 200 || response.status >= 300) {
          throw new InnerTubeHttpError(response.status);
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(response.body);
        } catch {
          throw new Error('InnerTube returned invalid JSON');
        }
        const object = asJsonObject(parsed);
        if (!object) {
          throw new Error('InnerTube returned a non-object response');
        }
        return object;
      } catch (error) {
        lastError = error;
        if (attempt >= maxAttempts || !isTransientError(error)) {
          throw error;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('InnerTube request failed');
  }

  /** Starts a WEB_REMIX browse; refreshes visitor data and retries on 400/403 or empty contents. */
  async browseRoot(
    browseId: string,
    options: BrowseOptions = {},
  ): Promise<Record<string, unknown>> {
    let config = await this.getWebConfig();
    const execute = async (cfg: WebConfig): Promise<Record<string, unknown>> => {
      const body: Record<string, unknown> = {
        context: this.buildContext('WEB_REMIX', cfg.clientVersion, cfg.visitorData),
        browseId,
      };
      if (options.params?.trim()) {
        body.params = options.params.trim();
      }
      return this.post(`${MUSIC_API}/browse?key=${cfg.apiKey}&prettyPrint=false`, body, {
        clientName: 'WEB_REMIX',
        clientVersion: cfg.clientVersion,
        userAgent: WEB_USER_AGENT,
        timeoutMs: options.timeoutMs,
        maxAttempts: options.maxAttempts,
      });
    };
    let root: Record<string, unknown>;
    try {
      root = await execute(config);
    } catch (error) {
      if (
        error instanceof InnerTubeHttpError &&
        (error.responseCode === 400 || error.responseCode === 403)
      ) {
        const fresh = await this.refreshWebConfig();
        if (!fresh) {
          throw error;
        }
        config = fresh;
        root = await execute(config);
      } else {
        throw error;
      }
    }
    const contents = objField(root, 'contents');
    if (!contents || Object.keys(contents).length === 0) {
      const fresh = await this.refreshWebConfig();
      if (fresh) {
        try {
          root = await execute(fresh);
        } catch {
          // Keep the original response.
        }
      }
    }
    return root;
  }

  async browseContinuation(token: string): Promise<Record<string, unknown>> {
    const config = await this.getWebConfig();
    return this.post(
      `${MUSIC_API}/browse?key=${config.apiKey}&prettyPrint=false`,
      {
        context: this.buildContext('WEB_REMIX', config.clientVersion, config.visitorData),
        continuation: token,
      },
      {
        clientName: 'WEB_REMIX',
        clientVersion: config.clientVersion,
        userAgent: WEB_USER_AGENT,
      },
    );
  }

  private async youtubeWebSearch(
    query: string,
    params: string | null,
    timeoutMs: number,
  ): Promise<Record<string, unknown>> {
    const body: Record<string, unknown> = {
      context: this.buildContext('WEB', YOUTUBE_WEB_VERSION, null),
      query: query.trim(),
    };
    if (params) {
      body.params = params;
    }
    return this.post(
      `${YOUTUBE_API}/search?key=${YOUTUBE_WEB_KEY}&prettyPrint=false`,
      body,
      {
        clientName: 'WEB',
        clientVersion: YOUTUBE_WEB_VERSION,
        userAgent: WEB_USER_AGENT,
        origin: YOUTUBE_ORIGIN,
        referer: `${YOUTUBE_ORIGIN}/`,
        timeoutMs,
      },
    );
  }

  private async musicSearch(
    config: WebConfig,
    query: string,
    params: string | null,
    timeoutMs: number,
  ): Promise<Record<string, unknown>> {
    const body: Record<string, unknown> = {
      context: this.buildContext('WEB_REMIX', config.clientVersion, config.visitorData),
      query: query.trim(),
    };
    if (params) {
      body.params = params;
    }
    return this.post(`${MUSIC_API}/search?key=${config.apiKey}&prettyPrint=false`, body, {
      clientName: 'WEB_REMIX',
      clientVersion: config.clientVersion,
      userAgent: WEB_USER_AGENT,
      timeoutMs,
    });
  }

  /** Fetches YouTube search suggestions, trying both public suggestion hosts. */
  async fetchSearchSuggestions(query: string): Promise<string[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }
    for (const baseUrl of SUGGEST_API_URLS) {
      try {
        const response = await this.transport.request(
          `${baseUrl}${encodeURIComponent(trimmed)}`,
          {
            method: 'GET',
            headers: { 'User-Agent': WEB_USER_AGENT },
            timeoutMs: SEARCH_REQUEST_TIMEOUT_MS,
          },
        );
        if (response.status < 200 || response.status >= 300) {
          continue;
        }
        const parsed: unknown = JSON.parse(response.body);
        if (!Array.isArray(parsed) || !Array.isArray(parsed[1])) {
          continue;
        }
        const suggestions = Array.from(
          new Set(
            parsed[1]
              .filter((item): item is string => typeof item === 'string')
              .map((item) => item.trim())
              .filter(Boolean),
          ),
        ).slice(0, 8);
        if (suggestions.length > 0) {
          return suggestions;
        }
      } catch {
        // Try the next suggestion host.
      }
    }
    return [];
  }

  /**
   * Searches songs with WEB_REMIX filters, then unfiltered music search, then
   * fresh visitor data, then YouTube WEB search. Dedupes and prefers music
   * artwork and album matches before applying the limit.
   */
  async searchSongs(query: string, limit: number = 30): Promise<YouTubeMusicTrack[]> {
    if (!query.trim()) {
      return [];
    }
    let config = await this.getWebConfig();
    const runSearch = async (cfg: WebConfig, params: string | null) => {
      const root = await this.musicSearch(cfg, query, params, SEARCH_REQUEST_TIMEOUT_MS);
      return parseSongRenderers(root);
    };
    let results: YouTubeMusicTrack[] = [];
    try {
      results = await runSearch(config, SONG_SEARCH_FILTER);
    } catch {
      results = [];
    }
    if (results.length === 0) {
      try {
        results = await runSearch(config, null);
      } catch {
        results = [];
      }
    }
    if (results.length === 0) {
      const fresh = await this.refreshWebConfig();
      if (fresh) {
        config = fresh;
        try {
          results = await runSearch(config, SONG_SEARCH_FILTER);
        } catch {
          results = [];
        }
        if (results.length === 0) {
          try {
            results = await runSearch(config, null);
          } catch {
            results = [];
          }
        }
      }
    }
    let candidates = results;
    if (candidates.length === 0) {
      try {
        const fallback = await this.youtubeWebSearch(query, null, SEARCH_REQUEST_TIMEOUT_MS);
        candidates = parseSongRenderers(fallback);
      } catch {
        candidates = [];
      }
    }
    const seen = new Set<string>();
    const unique: YouTubeMusicTrack[] = [];
    for (const track of candidates) {
      if (!track.videoId || seen.has(track.videoId)) {
        continue;
      }
      seen.add(track.videoId);
      unique.push(track);
    }
    const score = (track: YouTubeMusicTrack): number => {
      const url = track.artworkUrl ?? '';
      let host = '';
      try {
        host = new URL(url).hostname.toLowerCase();
      } catch {
        host = '';
      }
      const hostMatches = (domain: string): boolean =>
        host === domain || host.endsWith(`.${domain}`);
      const isMusicThumb =
        (hostMatches('googleusercontent.com') || hostMatches('ggpht.com')) &&
        !hostMatches('ytimg.com');
      return (isMusicThumb ? 2 : 0) + (track.album?.trim() ? 1 : 0);
    };
    return unique.sort((left, right) => score(right) - score(left)).slice(0, limit);
  }

  async searchMixed(query: string, limit: number = 20): Promise<YouTubeMusicTrack[]> {
    if (!query.trim()) {
      return [];
    }
    const config = await this.getWebConfig();
    let items: YouTubeMusicTrack[] = [];
    try {
      items = parseSongRenderers(
        await this.musicSearch(config, query, null, SEARCH_REQUEST_TIMEOUT_MS),
      );
    } catch {
      items = [];
    }
    if (items.length === 0) {
      try {
        items = parseSongRenderers(
          await this.youtubeWebSearch(query, null, SEARCH_REQUEST_TIMEOUT_MS),
        );
      } catch {
        items = [];
      }
    }
    const seen = new Set<string>();
    return items
      .filter((track) => {
        if (!track.videoId || seen.has(track.videoId)) {
          return false;
        }
        seen.add(track.videoId);
        return true;
      })
      .slice(0, limit);
  }

  private async searchEntities(
    query: string,
    kind: YouTubeMusicEntityKind,
    filter: string,
    limit: number,
  ): Promise<YouTubeMusicEntity[]> {
    if (!query.trim()) {
      return [];
    }
    const config = await this.getWebConfig();
    let items: YouTubeMusicEntity[] = [];
    try {
      const root = await this.musicSearch(config, query, filter, SEARCH_REQUEST_TIMEOUT_MS);
      items = parseEntityRenderers(root, kind);
    } catch {
      items = [];
    }
    if (items.length > 0) {
      return items.slice(0, limit);
    }
    try {
      const fallback = await this.youtubeWebSearch(query, null, SEARCH_REQUEST_TIMEOUT_MS);
      return parseEntityRenderers(fallback, kind).slice(0, limit);
    } catch {
      return [];
    }
  }

  async searchEntitiesFallback(
    query: string,
    kind: YouTubeMusicEntityKind,
    limit: number = 30,
  ): Promise<YouTubeMusicEntity[]> {
    if (!query.trim()) {
      return [];
    }
    const config = await this.getWebConfig();
    try {
      const root = await this.musicSearch(config, query, null, SEARCH_REQUEST_TIMEOUT_MS);
      return parseEntityRenderers(root, kind).slice(0, limit);
    } catch {
      return [];
    }
  }

  async searchArtists(query: string, limit: number = 30): Promise<YouTubeMusicEntity[]> {
    return this.searchEntities(query, 'artist', ARTIST_SEARCH_FILTER, limit);
  }

  async searchAlbums(query: string, limit: number = 30): Promise<YouTubeMusicEntity[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }
    const direct = await this.searchEntities(trimmed, 'album', ALBUM_SEARCH_FILTER, limit);
    if (direct.length > 0) {
      return direct;
    }
    const fallback = await this.searchEntitiesFallback(trimmed, 'album', limit);
    if (fallback.length > 0) {
      return fallback;
    }
    if (!trimmed.toLowerCase().includes('album')) {
      const albumQuery = await this.searchEntitiesFallback(`${trimmed} album`, 'album', limit);
      if (albumQuery.length > 0) {
        return albumQuery;
      }
    }
    return [];
  }

  async searchPlaylists(query: string, limit: number = 30): Promise<YouTubePlaylistSummary[]> {
    if (!query.trim()) {
      return [];
    }
    const config = await this.getWebConfig();
    let items: YouTubePlaylistSummary[] = [];
    try {
      const root = await this.musicSearch(
        config,
        query,
        PLAYLIST_SEARCH_FILTER,
        SEARCH_REQUEST_TIMEOUT_MS,
      );
      items = parsePlaylistRenderers(root);
    } catch {
      items = [];
    }
    if (items.length > 0) {
      return items.slice(0, limit);
    }
    try {
      const fallback = await this.youtubeWebSearch(
        query,
        PLAYLIST_SEARCH_FILTER,
        SEARCH_REQUEST_TIMEOUT_MS,
      );
      return parsePlaylistRenderers(fallback).slice(0, limit);
    } catch {
      return [];
    }
  }

  async searchVideos(query: string, limit: number = 10): Promise<YouTubeMusicTrack[]> {
    if (!query.trim()) {
      return [];
    }
    const config = await this.getWebConfig();
    try {
      const root = await this.musicSearch(
        config,
        query,
        VIDEO_SEARCH_FILTER,
        SEARCH_REQUEST_TIMEOUT_MS,
      );
      return parseSongRenderers(root).slice(0, limit);
    } catch {
      return [];
    }
  }

  private async fetchPlaylistViaNext(playlistId: string): Promise<unknown | null> {
    const config = await this.getWebConfig();
    try {
      const root = await this.post(
        `${MUSIC_API}/next?key=${config.apiKey}&prettyPrint=false`,
        {
          context: this.buildContext('WEB_REMIX', config.clientVersion, config.visitorData),
          playlistId,
          isAudioOnly: true,
        },
        {
          clientName: 'WEB_REMIX',
          clientVersion: config.clientVersion,
          userAgent: WEB_USER_AGENT,
          timeoutMs: RELATED_REQUEST_TIMEOUT_MS,
        },
      );
      return parseSongRenderers(root).length > 0 ? root : null;
    } catch {
      return null;
    }
  }

  private async fetchPlaylistRoot(browseId: string, isLiked: boolean): Promise<unknown | null> {
    try {
      const root = await this.browseRoot(browseId);
      if (hasPlaylistContent(root)) {
        return root;
      }
    } catch {
      // Continue with the fallback below.
    }
    if (isLiked || browseId.replace(/^VL/, '').startsWith('RD')) {
      const playlistId = isLiked ? 'VLM' : browseId.replace(/^VL/, '');
      const root = await this.fetchPlaylistViaNext(playlistId);
      if (root) {
        return root;
      }
    }
    return null;
  }

  /**
   * Loads a playlist and its continuation pages, deduping tracks and stopping
   * after maxTracks. isComplete stays true when maxTracks is satisfied exactly;
   * it turns false only when more pages remain or continuations fail.
   */
  async fetchPlaylist(
    playlistIdOrUrl: string,
    options: FetchPlaylistOptions = {},
  ): Promise<YouTubePlaylistResult | null> {
    const rawId = extractPlaylistId(playlistIdOrUrl);
    if (!rawId.trim()) {
      return null;
    }
    const isLiked = isYtLikedId(rawId);
    const browseId = isLiked ? YT_LIKED_BROWSE_ID : playlistBrowseId(rawId);
    const root = await this.fetchPlaylistRoot(browseId, isLiked);
    if (!root) {
      return null;
    }
    const header = playlistHeader(root);
    const title = extractTitleFromHeader(header, root) ?? (isLiked ? LIKED_YT_SONGS_TITLE : null);
    const author = extractPlaylistAuthor(header) ?? (isLiked ? 'YouTube Music' : null);
    const artworkUrl = extractArtworkFromHeader(header, root);
    const trackLimit =
      options.maxTracks == null ? null : Math.max(1, options.maxTracks);
    const rootObj = asJsonObject(root);
    const isNextResponse =
      objField(objField(rootObj, 'contents'), 'singleColumnMusicWatchNextResultsRenderer') !=
        null || objField(rootObj, 'currentVideoEndpoint') != null;
    const playlistPage =
      !isNextResponse &&
      (browseId.startsWith('VL') ||
        browseId.startsWith('FE') ||
        browseId.startsWith('PL') ||
        isLiked);
    const trackContainers = (page: unknown): unknown[] =>
      playlistPage ? playlistTrackContainers(page) : [page];
    const initialContainers = trackContainers(root);
    const initialSongs =
      initialContainers.length > 0
        ? initialContainers.flatMap((container) => parseSongRenderers(container))
        : [];
    const parsedInitial =
      initialSongs.length > 0 ? initialSongs : parseSongRenderers(root);
    const seenInitial = new Set<string>();
    const dedupedInitial = parsedInitial.filter((song) => {
      if (seenInitial.has(song.videoId)) {
        return false;
      }
      seenInitial.add(song.videoId);
      return true;
    });
    const songs =
      trackLimit != null ? dedupedInitial.slice(0, trackLimit) : dedupedInitial;

    if (songs.length === 0 && initialContainers.length === 0) {
      if (header) {
        if ((trackCountFromHeader(header) ?? 0) > 0) {
          return null;
        }
        return {
          id: rawId,
          title: title ?? (isLiked ? LIKED_YT_SONGS_TITLE : 'YouTube Playlist'),
          author,
          artworkUrl,
          trackCount: 0,
          tracks: [],
          isComplete: true,
        };
      }
      return null;
    }

    const continuation = (containers: unknown[], pageJson: unknown): string | null => {
      if (playlistPage) {
        for (const container of containers) {
          const token = playlistTrackContinuationToken(container);
          if (token) {
            return token;
          }
        }
        return null;
      }
      for (const container of containers) {
        const token = genericContinuationToken(container);
        if (token) {
          return token;
        }
      }
      return genericContinuationToken(pageJson);
    };

    let token = continuation(initialContainers, root);
    if ((trackLimit != null || options.progressive) && songs.length > 0) {
      options.onPageLoaded?.(songs.slice());
    }
    const seenTokens = new Set<string>();
    let page = 0;
    let truncated = false;
    while (
      token &&
      page < MAX_CONTINUATION_PAGES &&
      (trackLimit == null || songs.length < trackLimit)
    ) {
      const currentToken = token;
      if (seenTokens.has(currentToken)) {
        truncated = true;
        break;
      }
      seenTokens.add(currentToken);
      let nextPage: unknown | null = null;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          nextPage = await this.browseContinuation(currentToken);
          break;
        } catch {
          nextPage = null;
        }
      }
      if (!nextPage) {
        truncated = true;
        break;
      }
      const pageContainers = trackContainers(nextPage);
      const pageSongs =
        pageContainers.length > 0
          ? pageContainers.flatMap((container) => parseSongRenderers(container))
          : playlistPage
            ? []
            : parseSongRenderers(nextPage);
      const nextToken = continuation(pageContainers, nextPage);
      if (pageSongs.length === 0) {
        if (!nextToken) {
          if (playlistPage && isFinalPlaylistContinuation(nextPage)) {
            token = null;
            break;
          }
          truncated = true;
          break;
        }
        token = nextToken;
        page += 1;
        continue;
      }
      const knownVideoIds = new Set(songs.map((song) => song.videoId));
      let newSongs = pageSongs.filter((song) => {
        if (!song.videoId || knownVideoIds.has(song.videoId)) {
          return false;
        }
        knownVideoIds.add(song.videoId);
        return true;
      });
      if (trackLimit != null) {
        newSongs = newSongs.slice(0, Math.max(0, trackLimit - songs.length));
      }
      songs.push(...newSongs);
      if (trackLimit != null || options.progressive) {
        options.onPageLoaded?.(songs.slice());
      }
      token = nextToken;
      page += 1;
    }
    if (token && (trackLimit == null || songs.length < trackLimit)) {
      truncated = true;
    }
    if (trackLimit == null && songs.length > 0) {
      options.onPageLoaded?.(songs.slice());
    }
    if (songs.length === 0) {
      return null;
    }
    return {
      id: rawId,
      title: title ?? '',
      author,
      artworkUrl,
      trackCount: trackCountFromHeader(header) ?? songs.length,
      tracks: songs,
      isComplete: !truncated,
    };
  }

  private async collectBrowseSongPages(
    root: unknown,
    limit: number | null,
  ): Promise<YouTubeMusicTrack[]> {
    const shelves = collectObjects(root, 'musicPlaylistShelfRenderer');
    const allShelves =
      shelves.length > 0 ? shelves : collectObjects(root, 'musicShelfRenderer');
    let primaryShelf: Record<string, unknown> | null = null;
    for (const shelf of allShelves) {
      const titleRuns = arrayField(objField(shelf, 'title'), 'runs');
      const heading = Array.isArray(titleRuns)
        ? titleRuns
            .map((item) => stringField(asJsonObject(item), 'text') ?? '')
            .join('')
            .trim()
            .toLowerCase()
        : '';
      if (heading === 'songs' || heading === 'tracks') {
        primaryShelf = shelf;
        break;
      }
    }
    primaryShelf = primaryShelf ?? allShelves[0] ?? null;
    const songs = parseSongRenderers(primaryShelf ?? root);
    if (!primaryShelf) {
      return limit != null ? songs.slice(0, limit) : songs;
    }
    let token = playlistTrackContinuationToken(primaryShelf);
    const seenTokens = new Set<string>();
    const known = new Set(songs.map((song) => song.videoId));
    let page = 0;
    const maxPages = limit != null ? Math.floor(limit / 20) + 10 : 50;
    while (
      token &&
      page < maxPages &&
      (limit == null || songs.length < limit)
    ) {
      const current = token;
      if (seenTokens.has(current)) {
        break;
      }
      seenTokens.add(current);
      let nextPage: unknown | null = null;
      try {
        nextPage = await this.browseContinuation(current);
      } catch {
        nextPage = null;
      }
      if (!nextPage) {
        break;
      }
      const containers = playlistTrackContainers(nextPage);
      if (containers.length === 0) {
        break;
      }
      const pageSongs = containers.flatMap((container) => parseSongRenderers(container));
      for (const song of pageSongs) {
        if (known.has(song.videoId)) {
          continue;
        }
        known.add(song.videoId);
        songs.push(song);
      }
      token = null;
      for (const container of containers) {
        const next = playlistTrackContinuationToken(container);
        if (next) {
          token = next;
          break;
        }
      }
      page += 1;
    }
    return limit != null ? songs.slice(0, limit) : songs;
  }

  async browseSongs(
    browseId: string,
    params: string | null = null,
    limit: number | null = null,
  ): Promise<YouTubeMusicTrack[]> {
    const root = await this.browseRoot(browseId, { params });
    return this.collectBrowseSongPages(root, limit);
  }

  private emptyHomePage(): HomePage {
    return {
      shelves: [],
      chips: [],
      continuationToken: null,
      backgroundUrl: null,
    };
  }

  private parseHomeSafely(root: unknown, includeChips: boolean): HomePage {
    const safe = <T,>(work: () => T, fallback: T): T => {
      try {
        return work();
      } catch {
        return fallback;
      }
    };
    return {
      shelves: safe(() => parseHomeShelves(root), []),
      chips: includeChips ? safe(() => parseHomeChips(root), []) : [],
      continuationToken: safe(() => parseHomeContinuationToken(root), null),
      backgroundUrl: safe(() => parseBackgroundHeroUrl(root), null),
    };
  }

  /** Loads and parses the home page; returns an empty page if browsing fails. */
  async fetchHomePage(): Promise<HomePage> {
    try {
      const root = await this.browseRoot(YT_HOME_BROWSE_ID);
      return this.parseHomeSafely(root, true);
    } catch {
      return this.emptyHomePage();
    }
  }

  async fetchHomeContinuation(token: string): Promise<HomePage> {
    if (!token.trim()) {
      return this.emptyHomePage();
    }
    try {
      const root = await this.browseContinuation(token);
      const safe = <T,>(work: () => T, fallback: T): T => {
        try {
          return work();
        } catch {
          return fallback;
        }
      };
      let shelves = safe(() => parseHomeContinuationShelves(root), []);
      if (shelves.length === 0) {
        shelves = safe(() => parseHomeShelves(root), []);
      }
      const continuationToken = safe(() => parseHomeContinuationToken(root), null);
      return {
        shelves,
        chips: [],
        continuationToken,
        backgroundUrl: null,
      };
    } catch {
      return this.emptyHomePage();
    }
  }

  async fetchHomeChip(chip: { browseId?: string | null; params?: string | null }): Promise<HomePage> {
    const browseId = chip.browseId?.trim() || YT_HOME_BROWSE_ID;
    try {
      const root = await this.browseRoot(browseId, {
        params: chip.params ?? undefined,
        timeoutMs: SEARCH_REQUEST_TIMEOUT_MS,
      });
      const page = this.parseHomeSafely(root, false);
      return { ...page, chips: [] };
    } catch {
      return this.emptyHomePage();
    }
  }

  async fetchHomeSongs(): Promise<YouTubeMusicTrack[]> {
    try {
      const root = await this.browseRoot(YT_HOME_BROWSE_ID);
      return parseHomeFeedSongs(root);
    } catch {
      return [];
    }
  }
}


